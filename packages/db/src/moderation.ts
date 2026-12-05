import { sql } from "kysely"

/** Whether the users row under `alias` is banned right now. */
export const isBannedSql = (alias: string) =>
  sql<boolean>`(coalesce(${sql.ref(`${alias}.banned`)}, false) and (${sql.ref(`${alias}.banExpires`)} is null or ${sql.ref(`${alias}.banExpires`)} > (CURRENT_TIMESTAMP at time zone 'UTC')))`
