import type { AccountDeletion } from "@taiyomoe/auth/server"
import { DELETED_USER_ID, type DB, isBannedSql, type Kysely, sql } from "@taiyomoe/db"
import { getDataExportKey, getOwnedAvatarKey, type Storage } from "@taiyomoe/s3"
import { drainSearchOutbox, type Meilisearch } from "@taiyomoe/search"
import z from "zod"

export const deletionBlockersSchema = z.object({
  ownedGroups: z
    .object({
      id: z.uuid().meta({ description: "The ID of the group." }),
      name: z.string().meta({ description: "The name of the group." }),
    })
    .array()
    .meta({
      description:
        "The groups you own. Transfer each one to another member, or delete it, before deleting your account.",
    }),
  lastAdmin: z.boolean().meta({
    description: "Whether you are the only admin: another user must be made admin first.",
  }),
})

export const getDeletionBlockers = async (db: Kysely<DB>, userId: string) => {
  const [ownedGroups, otherAdmin, user] = await Promise.all([
    db
      .selectFrom("groupMemberships as m")
      .innerJoin("groups as g", "g.id", "m.groupId")
      .select(["g.id", "g.name"])
      .where("m.userId", "=", userId)
      .where("m.role", "=", "OWNER")
      .where("g.deletedAt", "is", null)
      .orderBy("g.name")
      .execute(),
    db
      .selectFrom("users")
      .select("id")
      .where("role", "=", "ADMIN")
      .where("id", "!=", userId)
      .where(sql<boolean>`not (${isBannedSql("users")})`)
      .limit(1)
      .executeTakeFirst(),
    db.selectFrom("users").select("role").where("id", "=", userId).executeTakeFirst(),
  ])

  return { ownedGroups, lastAdmin: user?.role === "ADMIN" && otherAdmin === undefined }
}

/** What keeps the user from deleting their account now, as an error code, or null. */
const getBlockerCode = async (db: Kysely<DB>, userId: string) => {
  // A ban revokes every session, but one left over must not let a banned user leave and come back.
  const banned = await db
    .selectFrom("users")
    .select("id")
    .where("id", "=", userId)
    .where(isBannedSql("users"), "=", true)
    .executeTakeFirst()

  if (banned !== undefined) {
    return "BANNED_USER"
  }

  const { ownedGroups, lastAdmin } = await getDeletionBlockers(db, userId)

  if (ownedGroups.length > 0) {
    return "ACCOUNT_OWNS_GROUPS"
  }

  return lastAdmin ? "ACCOUNT_LAST_ADMIN" : null
}

/** What is left to delete outside the database once the account is gone. */
type Leftovers = {
  publicKeys: string[]
  privateKeys: string[]
}

/**
 * Deletes the account in one transaction. Personal data goes with the user row through its
 * cascading foreign keys. What other people still use stays, credited to the "Deleted user"
 * account: the catalog entries and chapters the user created, the reviews and moderation they
 * did, and the comment images someone else reuses. Comments stay for their replies, without an
 * author or text, and read as deleted.
 *
 * The username, display name and emails are free for anyone right after: we keep no tombstone.
 * Keeping the email, even hashed, would be personal data kept past a deletion request, and keeping
 * the name would block it for ever on behalf of nobody. It is safe because a ban revokes every
 * session and refuses new ones, so a banned user cannot delete their account to come back under
 * the same email. Nothing left on the site points at the old username, and audit entries keep the
 * old user ID, which no new account can get. If bans ever get evaded this way, keep the
 * `normalizedEmail` of banned accounts in a separate table for the length of the ban.
 */
const deleteAccountData = async (db: Kysely<DB>, userId: string) =>
  db.transaction().execute(async (trx) => {
    // Locks every admin, so two admins deleting themselves at once cannot leave none.
    await trx.selectFrom("users").select("id").where("role", "=", "ADMIN").forUpdate().execute()

    const user = await trx
      .selectFrom("users")
      .leftJoin("userProfiles as p", "p.userId", "users.id")
      .select(["users.image", "p.banner"])
      .where("users.id", "=", userId)
      .forUpdate("users")
      .executeTakeFirst()

    if (user === undefined) {
      return { blocker: null, leftovers: null }
    }

    const blocker = await getBlockerCode(trx, userId)

    if (blocker !== null) {
      return { blocker, leftovers: null }
    }

    const reassign = (table: keyof DB, column: string) =>
      sql`update ${sql.table(table)} set ${sql.ref(column)} = ${DELETED_USER_ID} where ${sql.ref(column)} = ${userId}`.execute(
        trx,
      )
    const sharedImage = sql<boolean>`(
      exists (
        select 1 from "commentImageUsages" as "u"
        inner join "comments" as "c" on "c"."id" = "u"."commentId"
        where "u"."imageId" = "commentImages"."id" and "c"."authorId" is distinct from ${userId}
      )
      or exists (
        select 1 from "commentImageFavorites" as "f"
        where "f"."imageId" = "commentImages"."id" and "f"."userId" != ${userId}
      )
    )`
    const [images, exports] = await Promise.all([
      trx
        .selectFrom("commentImages")
        .select("key")
        .where("uploaderId", "=", userId)
        .where(sharedImage, "=", false)
        .execute(),
      trx.selectFrom("dataExports").select("id").where("userId", "=", userId).execute(),
    ])

    await trx
      .updateTable("commentImages")
      .set({ uploaderId: DELETED_USER_ID })
      .where("uploaderId", "=", userId)
      .where(sharedImage, "=", true)
      .execute()
    // Like taking a vote back, a count that drifted stops at zero instead of failing the deletion.
    await trx
      .updateTable("comments")
      .set({ upvoteCount: sql<number>`greatest("upvoteCount" - 1, 0)` })
      .where("id", "in", (eb) =>
        eb.selectFrom("commentVotes").select("commentId").where("userId", "=", userId),
      )
      .execute()
    await trx
      .updateTable("userLists")
      .set({ upvoteCount: sql<number>`greatest("upvoteCount" - 1, 0)` })
      .where("id", "in", (eb) =>
        eb.selectFrom("userListVotes").select("listId").where("userId", "=", userId),
      )
      .execute()
    await trx
      .updateTable("mediaReviews")
      .set({ helpfulCount: sql<number>`greatest("helpfulCount" - 1, 0)` })
      .where("id", "in", (eb) =>
        eb.selectFrom("mediaReviewVotes").select("reviewId").where("userId", "=", userId),
      )
      .execute()
    await trx
      .updateTable("mediaRatingStats as s")
      .from("mediaRatings as r")
      .set((eb) => ({
        ratingCount: eb("s.ratingCount", "-", 1),
        ratingSum: eb("s.ratingSum", "-", eb.ref("r.score")),
        scoreCounts: sql<number[]>`array(
          select "c" - (case when "i" = "r"."score" then 1 else 0 end)
          from unnest("s"."scoreCounts") with ordinality as "t"("c", "i")
          order by "i"
        )`,
      }))
      .whereRef("r.mediaId", "=", "s.mediaId")
      .where("r.userId", "=", userId)
      .execute()
    // Their comments read as deleted from now on: there is nothing left to moderate.
    await trx
      .updateTable("commentReports")
      .set({ status: "DISMISSED", resolvedAt: sql<Date>`CURRENT_TIMESTAMP` })
      .where("status", "=", "OPEN")
      .where("commentId", "in", (eb) =>
        eb.selectFrom("comments").select("id").where("authorId", "=", userId),
      )
      .execute()

    // Comments stay for the replies under them but never show again: their text goes now.
    await trx
      .deleteFrom("commentRevisions")
      .where("commentId", "in", (eb) =>
        eb.selectFrom("comments").select("id").where("authorId", "=", userId),
      )
      .execute()
    await trx
      .updateTable("comments")
      .set({ content: "[deleted]", editedAt: null })
      .where("authorId", "=", userId)
      .execute()

    for (const [table, column] of REASSIGNED_COLUMNS) {
      await reassign(table, column)
    }

    // The trigger on readingRewards rebuilds readerTotals as rows go: they leave first.
    await trx.deleteFrom("readingRewards").where("userId", "=", userId).execute()
    await trx.deleteFrom("readerTotals").where("userId", "=", userId).execute()
    await trx.deleteFrom("userProfiles").where("userId", "=", userId).execute()
    await trx.deleteFrom("users").where("id", "=", userId).execute()

    const avatarKey = getOwnedAvatarKey(userId, user.image)

    return {
      blocker: null,
      leftovers: {
        publicKeys: [
          ...(avatarKey === null ? [] : [avatarKey]),
          ...(user.banner === null ? [] : [user.banner]),
          ...images.map(({ key }) => key),
        ],
        privateKeys: exports.map(({ id }) => getDataExportKey(userId, id)),
      } satisfies Leftovers,
    }
  })

/**
 * The columns that record who made or reviewed something other people still see. They move to
 * the "Deleted user" account instead of following the user out: the restrict ones would block the
 * deletion, and a null reviewer would read as a chapter nobody approved.
 *
 * @internal Exported for its tests.
 */
export const REASSIGNED_COLUMNS = [
  ["banners", "uploaderId"],
  ["banners", "deleterId"],
  ["blockedCommentImages", "blockerId"],
  ["chapters", "uploaderId"],
  ["chapters", "reviewerId"],
  ["chapters", "deleterId"],
  ["commentImages", "removerId"],
  ["commentReports", "resolverId"],
  ["comments", "deleterId"],
  ["covers", "uploaderId"],
  ["covers", "deleterId"],
  ["groupCreationRequests", "reviewerId"],
  ["groupMemberships", "addedBy"],
  ["groupOwnershipRequests", "reviewerId"],
  ["groupReports", "reviewerId"],
  ["groups", "creatorId"],
  ["groups", "deleterId"],
  ["mediaReviewReports", "resolverId"],
  ["mediaReviews", "deleterId"],
  ["mediaSuggestions", "reviewerId"],
  ["medias", "creatorId"],
  ["medias", "deleterId"],
  ["pageReports", "resolverId"],
  ["sessions", "impersonatedBy"],
  ["staffs", "creatorId"],
  ["staffs", "deleterId"],
  ["titles", "creatorId"],
  ["titles", "deleterId"],
  ["userReports", "reviewerId"],
] as const satisfies ReadonlyArray<readonly [keyof DB, string]>

export const createAccountDeletion = ({
  db,
  storage,
  privateStorage,
  meili,
  mediasIndex,
  webOrigin,
  onError,
}: {
  db: Kysely<DB>
  storage: Storage
  privateStorage: Storage
  meili: Meilisearch
  mediasIndex: string
  webOrigin: string
  onError: (err: unknown) => void
}): AccountDeletion => {
  // The account is already gone: nothing retries a failure here, so it is reported.
  const cleanUp = async (userId: string, { publicKeys, privateKeys }: Leftovers) => {
    const [publicLeft, privateLeft] = await Promise.all([
      storage.deleteKeys(publicKeys),
      privateStorage.deleteKeys(privateKeys),
      drainSearchOutbox({ db, meili, mediasIndex }, { taskTimeoutMs: 2_000 }),
    ])
    const left = [...publicLeft, ...privateLeft]

    if (left.length > 0) {
      throw new Error(`The files of deleted user ${userId} were not deleted: ${left.join(", ")}`)
    }
  }

  return {
    getBlocker: (userId) => getBlockerCode(db, userId),
    getConfirmUrl: (token) => `${webOrigin}/account/delete?token=${encodeURIComponent(token)}`,
    deleteAccount: async (userId) => {
      const { blocker, leftovers } = await deleteAccountData(db, userId)

      if (leftovers !== null) {
        await cleanUp(userId, leftovers).catch(onError)
      }

      return blocker
    },
    onError,
  }
}
