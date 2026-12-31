import { type DB, type Kysely, userSettingsSchema } from "@taiyomoe/db"

/** The content ratings of the user's settings, or the default setting when signed out. */
export const getUserContentRatings = async (db: Kysely<DB>, userId: string | null) => {
  const row =
    userId === null
      ? undefined
      : await db.selectFrom("users").select("settings").where("id", "=", userId).executeTakeFirst()

  return userSettingsSchema.parse(row?.settings ?? {}).contentRating
}
