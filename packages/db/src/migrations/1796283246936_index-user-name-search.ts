import { type Kysely, sql } from "kysely"

const INDEXES = [
  { name: "users_username_trgm_idx", column: "username" },
  { name: "users_displayUsername_trgm_idx", column: "displayUsername" },
] as const

// User searches match any part of a name (ILIKE '%…%'), which only a trigram index can serve.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`.execute(db)

  for (const { name, column } of INDEXES) {
    await db.schema
      .createIndex(name)
      .on("users")
      .using("gin")
      .column(sql`${sql.ref(column)} gin_trgm_ops`)
      .execute()
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const { name } of INDEXES) {
    await db.schema.dropIndex(name).execute()
  }

  await sql`DROP EXTENSION IF EXISTS pg_trgm`.execute(db)
}
