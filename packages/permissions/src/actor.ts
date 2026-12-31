import { type DB, isBannedSql, type Kysely } from "@taiyomoe/db"
import type { Actor } from "./definition"
import { toRole } from "./rules"

/** The user as permissions see them, or `null` when no such user exists. */
export const loadActor = async (db: Kysely<DB>, userId: string) => {
  const [user, memberships] = await Promise.all([
    db
      .selectFrom("users")
      .select(["role", isBannedSql("users").as("banned")])
      .where("id", "=", userId)
      .executeTakeFirst(),
    db
      .selectFrom("groupMemberships")
      .innerJoin("groups", "groups.id", "groupMemberships.groupId")
      .select(["groupMemberships.groupId", "groupMemberships.role", "groupMemberships.permissions"])
      .where("groupMemberships.userId", "=", userId)
      .where("groups.deletedAt", "is", null)
      .execute(),
  ])

  if (user === undefined) {
    return null
  }

  return {
    id: userId,
    role: toRole(user.role),
    banned: user.banned,
    memberships,
  } satisfies Actor
}
