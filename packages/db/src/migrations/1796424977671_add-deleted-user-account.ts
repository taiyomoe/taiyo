import { type Kysely, sql } from "kysely"

type MigrationDb = {
  users: {
    id: string
    name: string
    username: string
    displayUsername: string
    emailVerified: boolean
    role: string
    banned: boolean
    banReason: string
  }
  userProfiles: { userId: string }
  commentImages: { uploaderId: string; sha256: string; removedAt: Date | null }
}

// DELETED_USER_ID when this migration was written.
const DELETED_USER_ID = "00000000-0000-4000-8000-0000000de1e7"

// No username a person can pick contains a hyphen, so "deleted-user" is always free. The display
// name can be taken: like 1795309019827_case-insensitive-display-names, its holder gets a suffix.
export async function up(db: Kysely<MigrationDb>): Promise<void> {
  const holder = await db
    .selectFrom("users")
    .select("id")
    .where((eb) => eb(eb.fn("lower", ["displayUsername"]), "=", "deleted user"))
    .executeTakeFirst()

  if (holder !== undefined) {
    for (let suffix = 2; ; suffix++) {
      const candidate = `Deleted user_${suffix}`
      const taken = await db
        .selectFrom("users")
        .select("id")
        .where((eb) => eb(eb.fn("lower", ["displayUsername"]), "=", candidate.toLowerCase()))
        .executeTakeFirst()

      if (taken === undefined) {
        await db
          .updateTable("users")
          .set({ displayUsername: candidate, name: candidate })
          .where("id", "=", holder.id)
          .execute()

        break
      }
    }
  }

  await db
    .insertInto("users")
    .values({
      id: DELETED_USER_ID,
      name: "Deleted user",
      username: "deleted-user",
      displayUsername: "Deleted user",
      emailVerified: false,
      role: "USER",
      banned: true,
      banReason: "Stands in for deleted accounts",
    })
    .execute()
  await db.insertInto("userProfiles").values({ userId: DELETED_USER_ID }).execute()

  // The images other people still use pass to this account, and two deleted users may have
  // uploaded the same file: only a person's own uploads need to be unique.
  await db.schema.dropIndex("commentImages_uploaderId_sha256_key").execute()
  await db.schema
    .createIndex("commentImages_uploaderId_sha256_key")
    .unique()
    .on("commentImages")
    .columns(["uploaderId", "sha256"])
    .where(sql.ref("removedAt"), "is", null)
    .where(sql.ref("uploaderId"), "<>", DELETED_USER_ID)
    .execute()
}

export async function down(db: Kysely<MigrationDb>): Promise<void> {
  await db.schema.dropIndex("commentImages_uploaderId_sha256_key").execute()
  await db.schema
    .createIndex("commentImages_uploaderId_sha256_key")
    .unique()
    .on("commentImages")
    .columns(["uploaderId", "sha256"])
    .where(sql.ref("removedAt"), "is", null)
    .execute()
  await db.deleteFrom("userProfiles").where("userId", "=", DELETED_USER_ID).execute()
  await db.deleteFrom("users").where("id", "=", DELETED_USER_ID).execute()
}
