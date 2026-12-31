import { type RawBuilder, sql } from "kysely"
import { DEFAULT_USER_SETTINGS, type UserSettings } from "./user-settings"

/**
 * A user setting read in SQL from the `settings` column of `table` (or the only `users` in scope),
 * falling back on its default when the user never saved it.
 */
export const userSettingSql = <Key extends keyof UserSettings>(
  key: Key,
  table?: string,
): RawBuilder<UserSettings[Key]> => {
  const settings = sql.ref(table === undefined ? "settings" : `${table}.settings`)
  const fallback = DEFAULT_USER_SETTINGS[key]

  return typeof fallback === "boolean"
    ? sql`coalesce((${settings} ->> ${sql.lit(key)})::boolean, ${fallback})`
    : sql`coalesce(${settings} -> ${sql.lit(key)}, ${JSON.stringify(fallback)}::jsonb)`
}
