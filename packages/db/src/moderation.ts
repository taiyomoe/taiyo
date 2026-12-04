import { sql } from "kysely"

/**
 * Whether the `users` row in scope is banned right now. Parenthesized, so a comparison such as
 * `= false` applies to the whole condition and not only to its last part.
 */
export const isBannedSql = sql<boolean>`(coalesce("users"."banned", false) and ("users"."banExpires" is null or "users"."banExpires" > (CURRENT_TIMESTAMP at time zone 'UTC')))`
