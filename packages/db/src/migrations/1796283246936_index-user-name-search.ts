import { type Kysely, sql } from "kysely"

// User searches match any part of a name (ILIKE '%…%'), which only a trigram index can serve.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`.execute(db)

  await db.schema
    .createIndex("users_username_trgm_idx")
    .on("users")
    .using("gin")
    .column(sql`"username" gin_trgm_ops`)
    .execute()
  await db.schema
    .createIndex("users_displayUsername_trgm_idx")
    .on("users")
    .using("gin")
    .column(sql`"displayUsername" gin_trgm_ops`)
    .execute()
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropIndex("users_displayUsername_trgm_idx").execute()
  await db.schema.dropIndex("users_username_trgm_idx").execute()
  await sql`DROP EXTENSION IF EXISTS pg_trgm`.execute(db)
}
