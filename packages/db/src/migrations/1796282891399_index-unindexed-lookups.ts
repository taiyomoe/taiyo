import { type Kysely, sql } from "kysely"

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema.createIndex("accounts_userId_idx").on("accounts").column("userId").execute()
  await db.schema.createIndex("sessions_userId_idx").on("sessions").column("userId").execute()
  await db.schema
    .createIndex("userHistories_chapterId_idx")
    .on("userHistories")
    .column("chapterId")
    .execute()
  await db.schema
    .createIndex("readingRewards_chapterId_idx")
    .on("readingRewards")
    .column("chapterId")
    .execute()
  await db.schema
    .createIndex("pageBookmarks_chapterId_idx")
    .on("pageBookmarks")
    .column("chapterId")
    .execute()
  await db.schema
    .createIndex("groups_name_lower_idx")
    .on("groups")
    .column(sql`lower("name")`)
    .where(sql.ref("deletedAt"), "is", null)
    .execute()
  await db.schema
    .createIndex("staffs_name_lower_idx")
    .on("staffs")
    .column(sql`lower("name")`)
    .where(sql.ref("deletedAt"), "is", null)
    .execute()
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropIndex("staffs_name_lower_idx").execute()
  await db.schema.dropIndex("groups_name_lower_idx").execute()
  await db.schema.dropIndex("pageBookmarks_chapterId_idx").execute()
  await db.schema.dropIndex("readingRewards_chapterId_idx").execute()
  await db.schema.dropIndex("userHistories_chapterId_idx").execute()
  await db.schema.dropIndex("sessions_userId_idx").execute()
  await db.schema.dropIndex("accounts_userId_idx").execute()
}
