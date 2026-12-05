import { userAudit } from "@taiyomoe/audit"
import { config } from "@taiyomoe/config"
import { Hono } from "hono"
import { describeRoute, resolver } from "hono-openapi"
import z from "zod"
import { audited } from "../middlewares/audited-middleware"
import { validateJson } from "../middlewares/validate-json-middleware"
import { withAuth } from "../middlewares/with-auth-middleware"
import { withTransaction } from "../middlewares/with-transaction-middleware"
import { renameUser } from "../user-account"
import { auditChanges } from "../utils/audit"
import { getOpenApiResponses } from "../utils/openapi-helper"
import { apiSuccessEnvelope, displayNameSchema } from "../utils/schemas"

const bodySchema = z.object({
  username: z.string().trim().regex(config.auth.username.regex).optional().meta({
    description: "The handle used in your profile URL. It is saved in lowercase.",
    example: "sunny_reader",
  }),
  displayName: displayNameSchema
    .optional()
    .meta({ description: "The name shown next to your content.", example: "Sunny Reader" }),
})
const accountSchema = z.object({
  username: z.string().meta({ description: "Your username.", example: "sunny_reader" }),
  displayUsername: z.string().meta({ description: "Your display name.", example: "Sunny Reader" }),
  name: z.string().meta({
    description: "Your display name, as the auth endpoints return it.",
    example: "Sunny Reader",
  }),
})

export const updateMyAccountHandler = new Hono().patch(
  "/me/account",
  describeRoute({
    summary: "Update my account",
    description:
      "Updates your username, your display name, or both, and leaves the omitted one unchanged. Both stay unique across Taiyō, ignoring case.\n\n**Authentication:** signed-in user.",
    tags: ["Profile"],
    responses: {
      200: {
        description: "Account updated.",
        content: { "application/json": { schema: resolver(apiSuccessEnvelope(accountSchema)) } },
      },
      ...getOpenApiResponses({
        401: true,
        403: true,
        409: "The username or the display name is already taken.",
        422: "The request body failed validation.",
      }),
    },
  }),
  audited(userAudit.ACCOUNT_UPDATE, (c) => ({ id: c.var.user?.id })),
  withAuth(),
  validateJson(bodySchema),
  withTransaction,
  async (c) => {
    const { db, user } = c.var
    const { username, displayName } = c.var.json
    const before = await db
      .selectFrom("users")
      .select(["username", "displayUsername", "name"])
      .where("id", "=", user.id)
      .forUpdate()
      .executeTakeFirstOrThrow()

    if (username === undefined && displayName === undefined) {
      return c.ok(before)
    }

    const renamed = await renameUser(c.var, user.id, { username, displayName })

    if (!renamed.ok) {
      return c.fail(renamed.error)
    }

    c.var.audit.set({ changes: auditChanges(before, renamed.user) })

    return c.ok(renamed.user)
  },
)
