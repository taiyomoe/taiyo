import type { Auth } from "@taiyomoe/auth/server"
import {
  COSMETIC_CATALOG,
  type CosmeticKind,
  type DB,
  type Kysely,
  type Role,
  sql,
} from "@taiyomoe/db"
import { isUniqueViolation } from "./utils/database-errors"

type AccountContext = {
  db: Kysely<DB>
  auth: Auth
  afterCommit: (cb: () => Promise<void>) => void
}

// Better Auth serves each session with the user it cached when the session was written, its own
// routes (admin plugin included) too, until the session is rewritten.
const updateUsers = ({ db, auth, afterCommit }: AccountContext, userIds: readonly string[]) => {
  afterCommit(async () => {
    const { internalAdapter } = await auth.$context

    await Promise.all(
      userIds.map(async (id) => {
        const user = await internalAdapter.findUserById(id)

        if (user) {
          await internalAdapter.refreshUserSessions(user)
        }
      }),
    )
  })

  return db.updateTable("users").where("id", "in", userIds)
}

/**
 * Updates the user's row and refreshes their sessions once the transaction commits. Write the
 * `users` columns the session carries (name, avatar, role, settings, cosmetics…) through here.
 */
export const updateUser = (ctx: AccountContext, userId: string) => updateUsers(ctx, [userId])

const isTaken = (
  db: Kysely<DB>,
  userId: string,
  column: "username" | "displayUsername",
  value: string,
) =>
  db
    .selectFrom("users")
    .select("id")
    // Usernames are saved in lowercase, display names are unique on their lowercase form.
    .where(
      column === "username" ? sql.ref(column) : sql`lower(${sql.ref(column)})`,
      "=",
      value.toLowerCase(),
    )
    .where("id", "!=", userId)
    .executeTakeFirst()
    .then((row) => row !== undefined)

/**
 * Changes the username, the display name or both. The username is saved in lowercase, and both
 * stay unique across Taiyō, ignoring case. `name` mirrors the display name for Better Auth.
 */
export const renameUser = async (
  ctx: AccountContext,
  userId: string,
  { username, displayName }: { username?: string | undefined; displayName?: string | undefined },
) => {
  if (username !== undefined && (await isTaken(ctx.db, userId, "username", username))) {
    return { ok: false, error: "USERNAME_TAKEN" } as const
  }

  if (
    displayName !== undefined &&
    (await isTaken(ctx.db, userId, "displayUsername", displayName))
  ) {
    return { ok: false, error: "DISPLAY_NAME_TAKEN" } as const
  }

  try {
    const user = await updateUser(ctx, userId)
      .set({
        ...(username === undefined ? {} : { username: username.toLowerCase() }),
        ...(displayName === undefined ? {} : { displayUsername: displayName, name: displayName }),
      })
      .returning(["username", "displayUsername", "name"])
      .executeTakeFirstOrThrow()

    return { ok: true, user } as const
  } catch (err) {
    if (isUniqueViolation(err, "users_username_key")) {
      return { ok: false, error: "USERNAME_TAKEN" } as const
    }

    if (isUniqueViolation(err, "users_displayUsername_lower_key")) {
      return { ok: false, error: "DISPLAY_NAME_TAKEN" } as const
    }

    throw err
  }
}

/**
 * Equips a cosmetic of each given kind, or unequips it with null, and leaves the omitted kinds as
 * they are. It does not check that the users unlocked them.
 */
export const equipCosmetics = async (
  ctx: AccountContext,
  userIds: readonly string[],
  equipped: Partial<Record<CosmeticKind, string | null | undefined>>,
) => {
  const { NAME_EFFECT: nameEffect, TITLE: title, AVATAR_BORDER: avatarBorder } = equipped

  if (userIds.length === 0) {
    return
  }

  if (nameEffect !== undefined || avatarBorder !== undefined) {
    await updateUsers(ctx, userIds)
      .set({
        ...(nameEffect === undefined ? {} : { nameEffect }),
        ...(avatarBorder === undefined ? {} : { avatarBorder }),
      })
      .execute()
  }

  if (title !== undefined) {
    await ctx.db
      .insertInto("userProfiles")
      .values(userIds.map((userId) => ({ userId, title })))
      .onConflict((oc) => oc.column("userId").doUpdateSet({ title }))
      .execute()
  }
}

// Cosmetics granted by a role the user no longer holds, which equipping would now refuse.
const lockedFor = (kind: CosmeticKind, role: Role) =>
  Object.entries(COSMETIC_CATALOG[kind])
    .filter(([, { unlock }]) => unlock.type === "role" && !unlock.roles.includes(role))
    .map(([key]) => key)
const unlessLocked = (column: "nameEffect" | "avatarBorder", locked: readonly string[]) => {
  const ref = sql.ref<string | null>(column)

  return locked.length === 0
    ? ref
    : sql<string | null>`case when ${ref} in (${sql.join(locked)}) then null else ${ref} end`
}

/**
 * Gives the users a role, which applies to their very next request, and unequips the cosmetics
 * it does not unlock.
 */
export const setUsersRole = async (ctx: AccountContext, userIds: readonly string[], role: Role) => {
  if (userIds.length === 0) {
    return
  }

  const lockedTitles = lockedFor("TITLE", role)

  await updateUsers(ctx, userIds)
    .set({
      role,
      nameEffect: unlessLocked("nameEffect", lockedFor("NAME_EFFECT", role)),
      avatarBorder: unlessLocked("avatarBorder", lockedFor("AVATAR_BORDER", role)),
    })
    .execute()

  if (lockedTitles.length > 0) {
    await ctx.db
      .updateTable("userProfiles")
      .set({ title: null })
      .where("userId", "in", userIds)
      .where("title", "in", lockedTitles)
      .execute()
  }
}
