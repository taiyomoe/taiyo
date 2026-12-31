import type { DB, Kysely } from "@taiyomoe/db"
import { anonymousActor, authAudit, userActor, userAudit } from "@taiyomoe/audit"
import { AUTH_BASE_PATH, authEndpoints } from "@taiyomoe/auth/server"
import { createMiddleware } from "hono/factory"
import { z } from "zod"
import { auditChanges, resolveAuditOutcome } from "../utils/audit"

// Better Auth does not tell a provider callback that created the user from one that signed an
// existing user in: a user created around the time the request started counts as a social sign-up.
const NEW_USER_TOLERANCE_MS = 1000
const requestBodySchema = z
  .object({
    userId: z.string().optional(),
    email: z.string().optional(),
    username: z.string().optional(),
    provider: z.string().optional(),
    token: z.string().optional(),
  })
  .catch({})
const responseBodySchema = z
  .object({
    code: z.string().optional(),
    message: z.string().optional(),
    user: z.object({ id: z.string() }).optional(),
  })
  .catch({})
const toAuthPath = (requestPath: string) => {
  const path = requestPath.slice(AUTH_BASE_PATH.length)

  return path.startsWith("/callback/") ? "/callback/:id" : path
}
const readJson = async (message: Request | Response): Promise<unknown> => {
  if (!(message.headers.get("content-type") ?? "").includes("application/json")) {
    return {}
  }

  return message
    .clone()
    .json()
    .catch(() => ({}))
}
const readRedirectError = (response: Response) => {
  const location = response.headers.get("location")

  if (response.status < 300 || response.status >= 400 || location === null) {
    return undefined
  }

  return new URL(location, "http://localhost").searchParams.get("error") ?? undefined
}
const getUserSnapshot = (db: Kysely<DB>, userId: string) =>
  db
    .selectFrom("users")
    .select([
      "id",
      "name",
      "username",
      "displayUsername",
      "email",
      "emailVerified",
      "image",
      "role",
      "banned",
      "banReason",
      "banExpires",
      "createdAt",
    ])
    .where("id", "=", userId)
    .executeTakeFirst()
const findUserIdByIdentifier = async (
  db: Kysely<DB>,
  { email, username }: { email?: string | undefined; username?: string | undefined },
) => {
  if (email === undefined && username === undefined) {
    return undefined
  }

  const row = await db
    .selectFrom("users")
    .select("id")
    .where(email === undefined ? "username" : "email", "=", (email ?? username ?? "").toLowerCase())
    .executeTakeFirst()

  return row?.id
}

export const auditAuthRequest = createMiddleware(async (c, next) => {
  const path = toAuthPath(c.req.path)
  const endpoint = authEndpoints[path]

  if (endpoint === undefined) {
    return next()
  }

  const { auth, db, log } = c.var
  const startedAt = Date.now()
  const body = requestBodySchema.parse(await readJson(c.req.raw))
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  const requestedUserId =
    endpoint.target === undefined ? session?.user.id : (body.userId ?? c.req.query("id"))
  const userBefore =
    endpoint.snapshot === true && requestedUserId !== undefined
      ? await getUserSnapshot(db, requestedUserId)
      : undefined

  await next()

  const redirectError = readRedirectError(c.res)
  const outcome = redirectError === undefined ? resolveAuditOutcome(c.res.status) : "failure"
  const response = responseBodySchema.parse(
    outcome === "success" && endpoint.returnsUser !== true ? {} : await readJson(c.res),
  )
  const responseUserId = response.user?.id
  const createdUserId = endpoint.target === "created" ? responseUserId : undefined
  let signedInUserId = session === null && outcome === "success" ? responseUserId : undefined

  if (session === null && outcome === "success" && signedInUserId === undefined) {
    const cookie = c.res.headers
      .getSetCookie()
      .map((value) => value.split(";")[0] ?? "")
      .join("; ")
    const signedIn =
      cookie === "" ? null : await auth.api.getSession({ headers: new Headers({ cookie }) })

    signedInUserId = signedIn?.user.id
  }

  const signedInUser =
    signedInUserId === undefined ? undefined : await getUserSnapshot(db, signedInUserId)
  const actor = session?.user ?? signedInUser
  const targetId =
    createdUserId ??
    (endpoint.target === undefined ? actor?.id : requestedUserId) ??
    (await findUserIdByIdentifier(db, body))
  const isNewSocialUser =
    path === "/callback/:id" &&
    signedInUser !== undefined &&
    signedInUser.createdAt.getTime() >= startedAt - NEW_USER_TOLERANCE_MS
  const userAfter =
    userBefore !== undefined && targetId !== undefined && outcome === "success"
      ? await getUserSnapshot(db, targetId)
      : undefined
  const changes =
    userBefore !== undefined && userAfter !== undefined
      ? auditChanges(userBefore, userAfter)
      : undefined
  const method =
    endpoint.method ?? (path === "/callback/:id" ? c.req.path.split("/").at(-1) : body.provider)
  const reason =
    outcome === "success" ? undefined : (redirectError ?? response.code ?? response.message)
  let action = endpoint.audit

  if (isNewSocialUser) {
    action = authAudit.SIGN_UP
  } else if (path === "/delete-user" && body.token !== undefined) {
    // With the emailed token, the request confirms the deletion and deletes the account at once.
    action = userAudit.DELETE
  }

  log.audit({
    action: action.action,
    actor: actor === undefined ? anonymousActor : userActor(actor, session?.session),
    outcome,
    ...(typeof action.target === "string" && targetId !== undefined
      ? {
          target: {
            type: action.target,
            id: targetId,
            ...(method === undefined ? {} : { method }),
          },
        }
      : {}),
    ...(reason === undefined ? {} : { reason }),
    ...(changes === undefined ? {} : { changes }),
  })
})
