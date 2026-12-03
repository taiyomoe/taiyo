import { type Kysely, sql } from "kysely"

const BY_COLUMN = [
  { name: "accounts_userId_idx", table: "accounts", column: "userId" },
  { name: "sessions_userId_idx", table: "sessions", column: "userId" },
  { name: "userHistories_chapterId_idx", table: "userHistories", column: "chapterId" },
  { name: "readingRewards_chapterId_idx", table: "readingRewards", column: "chapterId" },
  { name: "pageBookmarks_chapterId_idx", table: "pageBookmarks", column: "chapterId" },
] as const
const BY_LOWER_NAME = [
  { name: "groups_name_lower_idx", table: "groups" },
  { name: "staffs_name_lower_idx", table: "staffs" },
] as const

export async function up(db: Kysely<unknown>): Promise<void> {
  for (const { name, table, column } of BY_COLUMN) {
    await db.schema.createIndex(name).on(table).column(column).execute()
  }

  for (const { name, table } of BY_LOWER_NAME) {
    await db.schema
      .createIndex(name)
      .on(table)
      .column(sql`lower("name")`)
      .where(sql.ref("deletedAt"), "is", null)
      .execute()
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const { name } of [...BY_COLUMN, ...BY_LOWER_NAME]) {
    await db.schema.dropIndex(name).execute()
  }
}
