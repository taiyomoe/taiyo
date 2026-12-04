import {
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3"
import { sql } from "@taiyomoe/db"
import { buildDataExport, expireDataExports, failDataExport } from "@taiyomoe/queue"
import { getDataExportKey, getPublicImageUrl } from "@taiyomoe/s3"
import { strFromU8, unzipSync } from "fflate"
import { describe, expect } from "vitest"
import type { Services } from "../../services"
import { signInAs } from "../helpers/auth"
import { seedChapter, seedMedia } from "../helpers/seed"
import { test } from "../setup"

const anyNumber: unknown = expect.any(Number)
const anyString: unknown = expect.any(String)
const anyDate: unknown = expect.any(Date)
const DAY_MS = 24 * 60 * 60 * 1000
const SECRETS = {
  passwordHash: "secret-password-hash",
  accessToken: "secret-discord-access-token",
  refreshToken: "secret-discord-refresh-token",
  totpSecret: "secret-totp-seed",
  backupCodes: "secret-backup-codes",
  pushEndpointPath: "secret-push-endpoint",
  pushKey: "secret-push-p256dh",
  pushAuth: "secret-push-auth",
  reportAboutUser: "secret-report-about-the-user",
  moderatorNote: "secret-moderator-note",
  privateListName: "secret-private-list-of-someone-else",
  staffIp: "198.51.100.66",
  staffBrowser: "secret-staff-browser",
}
const REVIEW_BODY = "A slow start, then every arc pays off. ".repeat(6)
/**
 * Where each column that points at a user lands in the archive, or why it is left out. A new one
 * fails the test until it is placed here, so the archive cannot silently miss a domain.
 */
const EXPORTED_REFERENCES: Record<string, string> = {
  "accounts.userId": "account.json",
  "banners.uploaderId": "left out: published catalog content",
  "blockedCommentImages.blockerId": "left out: a staff action",
  "chapters.reviewerId": "left out: a staff action",
  "chapters.uploaderId": "uploaded-chapters.json",
  "commentImageFavorites.userId": "favorite-comment-images.json",
  "commentImages.removerId": "left out: a staff action",
  "commentImages.uploaderId": "comment-images.json",
  "commentReports.reporterId": "reports.json",
  "commentReports.resolverId": "left out: a staff action",
  "commentThreads.profileId": "left out: comments others wrote on the profile are theirs",
  "commentVotes.userId": "comment-votes.json",
  "comments.authorId": "comments.json",
  "comments.deleterId": "left out: a staff action",
  "covers.uploaderId": "left out: published catalog content",
  "dataExports.userId": "left out: the archives themselves",
  "groupCreationRequests.reviewerId": "left out: a staff action",
  "groupCreationRequests.userId": "requests.json",
  "groupFollows.userId": "followed-groups.json",
  "groupInvitations.inviteeId": "group-invitations.json",
  "groupInvitations.inviterId": "left out: the invitation belongs to the person invited",
  "groupMemberships.addedBy": "left out: the membership belongs to the member",
  "groupMemberships.userId": "group-memberships.json",
  "groupOwnershipRequests.reviewerId": "left out: a staff action",
  "groupOwnershipRequests.userId": "requests.json",
  "groupReports.reporterId": "reports.json",
  "groupReports.reviewerId": "left out: a staff action",
  "groups.creatorId": "left out: published catalog content",
  "mangaDexSyncs.userId": "mangadex-imports.json",
  "mediaRatings.userId": "ratings.json",
  "mediaReviewReports.reporterId": "reports.json",
  "mediaReviewReports.resolverId": "left out: a staff action",
  "mediaReviewVotes.userId": "review-votes.json",
  "mediaReviews.deleterId": "left out: a staff action",
  "mediaReviews.userId": "reviews.json",
  "mediaSuggestions.authorId": "requests.json",
  "mediaSuggestions.reviewerId": "left out: a staff action",
  "medias.creatorId": "left out: published catalog content",
  "notificationActors.actorId": "left out: other people's notifications",
  "notifications.userId": "notifications.json",
  "pageBookmarks.userId": "bookmarks.json",
  "pageReports.reporterId": "reports.json",
  "pageReports.resolverId": "left out: a staff action",
  "pushSubscriptions.userId": "push-devices.json",
  "rankingResults.userId": "ranking-results.json",
  "readerTotals.userId": "left out: running totals behind ranking-results.json",
  "readingRewards.userId": "reading-rewards.json",
  "sessions.userId": "sessions.json",
  "shopPurchases.userId": "shop-purchases.json",
  "staffs.creatorId": "left out: published catalog content",
  "titles.creatorId": "left out: published catalog content",
  "twoFactors.userId": "left out: credentials",
  "userAchievements.userId": "achievements.json",
  "userCosmetics.userId": "cosmetics.json",
  "userFollows.followerId": "followed-users.json",
  "userFollows.followingId": "left out: following is the follower's choice",
  "userHistories.userId": "reading-history.json",
  "userLibraryEntries.userId": "library.json",
  "userListVotes.userId": "list-votes.json",
  "userLists.userId": "lists.json",
  "userProfiles.userId": "profile.json",
  "userReports.reporterId": "reports.json",
  "userReports.reviewerId": "left out: a staff action",
  "userReports.userId": "left out: reports about the user belong to their authors",
}

type Command = Parameters<S3Client["send"]>[0]
/** The client, with every command going through `send` first. */
const withSend = (
  s3: S3Client,
  send: (original: (command: Command) => Promise<unknown>, command: Command) => Promise<unknown>,
) =>
  new Proxy(s3, {
    get: (target, property, receiver): unknown =>
      property === "send"
        ? (command: Command) => send((next) => target.send(next), command)
        : Reflect.get(target, property, receiver),
  })
const failEveryKey = (command: DeleteObjectsCommand) => ({
  Errors: (command.input.Delete?.Objects ?? []).map(({ Key }) => ({ Key, Code: "InternalError" })),
})
const seedPending = async ({ db }: Services, userId: string, createdAt = new Date()) => {
  const row = await db
    .insertInto("dataExports")
    .values({ userId, createdAt })
    .returning("id")
    .executeTakeFirstOrThrow()

  return row.id
}
const readArchive = async (services: Services, userId: string, exportId: string) => {
  const { Body } = await services.s3.send(
    new GetObjectCommand({
      Bucket: services.s3PrivateBucket,
      Key: getDataExportKey(userId, exportId),
    }),
  )

  if (Body === undefined) {
    throw new Error("The archive is empty")
  }

  return unzipSync(await Body.transformToByteArray())
}
const hasArchive = async (services: Services, userId: string, exportId: string) =>
  services.s3
    .send(
      new HeadObjectCommand({
        Bucket: services.s3PrivateBucket,
        Key: getDataExportKey(userId, exportId),
      }),
    )
    .then(() => true)
    .catch(() => false)
/** A user who touched most of the site, with every secret the archive must leave out. */
const seedActiveUser = async (services: Services) => {
  const { db, s3, s3Bucket } = services
  const { userId, headers } = await signInAs(services)
  const other = await signInAs(services)
  const mediaId = await seedMedia(services, other.userId)
  const chapterId = await seedChapter(services, { mediaId, uploaderId: userId, number: 1 })
  const avatarKey = `users/${userId}/avatars/${crypto.randomUUID()}.png`

  await s3.send(new PutObjectCommand({ Bucket: s3Bucket, Key: avatarKey, Body: "avatar-bytes" }))
  await db
    .updateTable("users")
    .set({ image: getPublicImageUrl(avatarKey) })
    .where("id", "=", userId)
    .execute()
  await db
    .insertInto("accounts")
    .values([
      { userId, providerId: "credential", accountId: userId, password: SECRETS.passwordHash },
      {
        userId,
        providerId: "discord",
        accountId: "discord-1",
        accessToken: SECRETS.accessToken,
        refreshToken: SECRETS.refreshToken,
      },
    ])
    .execute()
  await db
    .insertInto("twoFactors")
    .values({ userId, secret: SECRETS.totpSecret, backupCodes: SECRETS.backupCodes })
    .execute()
  await db
    .insertInto("pushSubscriptions")
    .values((eb) => ({
      userId,
      sessionId: eb.selectFrom("sessions").select("id").where("userId", "=", userId).limit(1),
      endpoint: `https://push.example/${SECRETS.pushEndpointPath}`,
      p256dh: SECRETS.pushKey,
      auth: SECRETS.pushAuth,
    }))
    .execute()
  await db.insertInto("userLibraryEntries").values({ userId, mediaId, status: "READING" }).execute()
  await db.insertInto("userHistories").values({ userId, chapterId }).execute()

  const thread = await db
    .insertInto("commentThreads")
    .values({ mediaId })
    .returning("id")
    .executeTakeFirstOrThrow()
  const comment = await db
    .insertInto("comments")
    .values({ threadId: thread.id, authorId: userId, content: "Second version" })
    .returning("id")
    .executeTakeFirstOrThrow()

  await db
    .insertInto("commentRevisions")
    .values({ commentId: comment.id, content: "First version", createdAt: new Date() })
    .execute()
  await db
    .insertInto("userReports")
    .values([
      {
        reporterId: userId,
        userId: other.userId,
        reason: "SPAM",
        reviewerNote: SECRETS.moderatorNote,
      },
      { reporterId: other.userId, userId, reason: "HARASSMENT", details: SECRETS.reportAboutUser },
    ])
    .execute()

  const privateList = await db
    .insertInto("userLists")
    .values({ userId: other.userId, name: SECRETS.privateListName, visibility: "PRIVATE" })
    .returning("id")
    .executeTakeFirstOrThrow()

  await db.insertInto("userListVotes").values({ userId, listId: privateList.id }).execute()
  await db
    .insertInto("sessions")
    .values({
      userId,
      token: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + DAY_MS),
      ipAddress: SECRETS.staffIp,
      userAgent: SECRETS.staffBrowser,
      impersonatedBy: other.userId,
    })
    .execute()
  await db.insertInto("mediaRatings").values({ userId, mediaId, score: 8 }).execute()

  const [review, otherReview] = await db
    .insertInto("mediaReviews")
    .values([
      { userId, mediaId, body: REVIEW_BODY },
      { userId: other.userId, mediaId, body: REVIEW_BODY, containsSpoilers: true },
    ])
    .returning("id")
    .execute()

  await db
    .insertInto("mediaReviewVotes")
    .values({ userId, reviewId: otherReview?.id ?? "" })
    .execute()
  await db
    .insertInto("mediaReviewReports")
    .values({ reporterId: userId, reviewId: otherReview?.id ?? "", reason: "SPOILER" })
    .execute()

  return {
    reviewId: review?.id,
    otherReviewId: otherReview?.id,
    userId,
    headers,
    commentId: comment.id,
    chapterId,
    privateListId: privateList.id,
  }
}

describe("buildDataExport", () => {
  test("writes every domain of the account and none of its secrets", async ({ services }) => {
    const user = await seedActiveUser(services)
    const exportId = await seedPending(services, user.userId)
    const built = await buildDataExport(services, { exportId })

    expect(built).toMatchObject({ exportId, userId: user.userId, byteSize: anyNumber })

    const files = await readArchive(services, user.userId, exportId)
    const names = Object.keys(files)

    expect(names).toEqual(
      expect.arrayContaining([
        "README.txt",
        "account.json",
        "profile.json",
        "settings.json",
        "library.json",
        "reading-history.json",
        "bookmarks.json",
        "lists.json",
        "list-votes.json",
        "comments.json",
        "comment-votes.json",
        "comment-images.json",
        "favorite-comment-images.json",
        "followed-users.json",
        "followed-groups.json",
        "group-memberships.json",
        "group-invitations.json",
        "reports.json",
        "ratings.json",
        "reviews.json",
        "review-votes.json",
        "requests.json",
        "uploaded-chapters.json",
        "mangadex-imports.json",
        "notifications.json",
        "achievements.json",
        "reading-rewards.json",
        "ranking-results.json",
        "cosmetics.json",
        "shop-purchases.json",
        "sessions.json",
        "push-devices.json",
      ]),
    )

    const avatar = names.find((name) => name.startsWith("images/avatar."))

    expect(avatar).toBe("images/avatar.png")
    expect(strFromU8(files[avatar ?? ""] ?? new Uint8Array())).toBe("avatar-bytes")

    const json = (name: string): unknown => JSON.parse(strFromU8(files[name] ?? new Uint8Array()))

    expect(json("account.json")).toMatchObject({
      id: user.userId,
      signInMethods: [{ method: "password" }, { method: "discord" }],
    })
    expect(json("profile.json")).toMatchObject({ avatar: "images/avatar.png" })
    expect(json("comments.json")).toEqual([
      expect.objectContaining({
        id: user.commentId,
        content: "Second version",
        previousVersions: [{ content: "First version", replacedAt: anyString }],
      }),
    ])
    expect(json("uploaded-chapters.json")).toEqual([
      expect.objectContaining({ id: user.chapterId }),
    ])
    expect(json("reports.json")).toEqual([
      expect.objectContaining({ kind: "REVIEW", reviewId: user.otherReviewId, reason: "SPOILER" }),
      expect.objectContaining({ kind: "USER", reason: "SPAM" }),
    ])
    expect(json("ratings.json")).toEqual([expect.objectContaining({ score: 8 })])
    expect(json("reviews.json")).toEqual([
      expect.objectContaining({ id: user.reviewId, body: REVIEW_BODY, deletedAt: null }),
    ])
    expect(json("review-votes.json")).toEqual([
      expect.objectContaining({ reviewId: user.otherReviewId }),
    ])
    expect(json("list-votes.json")).toEqual([
      expect.objectContaining({ listId: user.privateListId, listName: null }),
    ])
    expect(json("sessions.json")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ openedByStaff: true, ipAddress: null, userAgent: null }),
      ]),
    )
    expect(json("sessions.json")).toHaveLength(2)
    expect(json("push-devices.json")).toHaveLength(1)

    for (const [name, content] of Object.entries(files)) {
      const text = strFromU8(content)

      for (const secret of Object.values(SECRETS)) {
        expect(text, `${name} leaks ${secret}`).not.toContain(secret)
      }
    }

    const sessionToken = await services.db
      .selectFrom("sessions")
      .select("token")
      .where("userId", "=", user.userId)
      .executeTakeFirstOrThrow()

    expect(strFromU8(files["sessions.json"] ?? new Uint8Array())).not.toContain(sessionToken.token)
  })

  test("accounts for every column that points at a user", async ({ services }) => {
    const { rows } = await sql<{ reference: string }>`
      select cl.relname || '.' || a.attname as "reference"
      from pg_constraint c
      join pg_class cl on cl.oid = c.conrelid
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
      where c.contype = 'f' and c.confrelid = '"users"'::regclass
      order by 1
    `.execute(services.db)
    const references = rows.map(({ reference }) => reference)

    expect(references).toEqual(Object.keys(EXPORTED_REFERENCES).sort())

    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)

    await buildDataExport(services, { exportId })

    const files = await readArchive(services, userId, exportId)
    const readme = strFromU8(files["README.txt"] ?? new Uint8Array())
    const unlisted = Object.values(EXPORTED_REFERENCES).filter(
      (destination) =>
        !destination.startsWith("left out: ") && !readme.includes(`\n${destination}: `),
    )

    expect(unlisted).toEqual([])
  })

  test("marks the export ready and notifies the user", async ({ services }) => {
    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)

    await buildDataExport(services, { exportId })

    const row = await services.db
      .selectFrom("dataExports")
      .selectAll()
      .where("id", "=", exportId)
      .executeTakeFirstOrThrow()

    expect(row).toMatchObject({ status: "READY", finishedAt: anyDate })
    expect(Number(row.byteSize)).toBeGreaterThan(0)
    expect(row.expiresAt?.getTime()).toBeGreaterThan(Date.now() + 6 * DAY_MS)

    const notification = await services.db
      .selectFrom("notifications")
      .select(["type", "payload"])
      .where("userId", "=", userId)
      .executeTakeFirstOrThrow()

    expect(notification).toEqual({ type: "DATA_EXPORT_READY", payload: { exportId } })
  })

  test("archives a fresh account with empty lists", async ({ services }) => {
    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)

    await buildDataExport(services, { exportId })

    const files = await readArchive(services, userId, exportId)

    expect(JSON.parse(strFromU8(files["library.json"] ?? new Uint8Array()))).toEqual([])
    expect(JSON.parse(strFromU8(files["profile.json"] ?? new Uint8Array()))).toMatchObject({
      avatar: null,
      banner: null,
    })
  })

  test("leaves no archive behind when the upload fails", async ({ services }) => {
    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)
    const s3 = withSend(services.s3, async (send, command) => {
      if (command instanceof PutObjectCommand || command instanceof CreateMultipartUploadCommand) {
        throw new Error("the store is down")
      }

      return send(command)
    })

    await expect(buildDataExport({ ...services, s3 }, { exportId })).rejects.toThrow(
      "the store is down",
    )
    expect(await hasArchive(services, userId, exportId)).toBe(false)

    const status = async () =>
      (
        await services.db
          .selectFrom("dataExports")
          .select("status")
          .where("id", "=", exportId)
          .executeTakeFirstOrThrow()
      ).status

    expect(await status()).toBe("PENDING")

    await failDataExport(services, exportId)

    expect(await status()).toBe("FAILED")
  })

  test("throws the archive away when the account goes while it is built", async ({ services }) => {
    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)
    const s3 = withSend(services.s3, async (send, command) => {
      const output = await send(command)

      if (
        command instanceof PutObjectCommand ||
        command instanceof CompleteMultipartUploadCommand
      ) {
        await services.db.deleteFrom("users").where("id", "=", userId).execute()
      }

      return output
    })

    expect(await buildDataExport({ ...services, s3 }, { exportId })).toBeUndefined()
    expect(await hasArchive(services, userId, exportId)).toBe(false)
  })

  test("does nothing for an export that is no longer pending", async ({ services }) => {
    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)

    await services.db
      .updateTable("dataExports")
      .set({ status: "FAILED" })
      .where("id", "=", exportId)
      .execute()

    expect(await buildDataExport(services, { exportId })).toBeUndefined()
    expect(await hasArchive(services, userId, exportId)).toBe(false)
  })
})

describe("expireDataExports", () => {
  test("deletes archives past their expiry", async ({ services }) => {
    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)

    await buildDataExport(services, { exportId })
    expect(await hasArchive(services, userId, exportId)).toBe(true)

    const notYet = await expireDataExports(services)

    expect(notYet.expired).toEqual([])

    const result = await expireDataExports(services, new Date(Date.now() + 8 * DAY_MS))

    expect(result.expired).toEqual([{ id: exportId, userId }])
    expect(await hasArchive(services, userId, exportId)).toBe(false)

    const row = await services.db
      .selectFrom("dataExports")
      .select("status")
      .where("id", "=", exportId)
      .executeTakeFirstOrThrow()

    expect(row.status).toBe("EXPIRED")
  })

  test("keeps an export the store failed to delete, for the next run", async ({ services }) => {
    const { userId } = await signInAs(services)
    const exportId = await seedPending(services, userId)

    await buildDataExport(services, { exportId })

    const later = new Date(Date.now() + 8 * DAY_MS)
    const s3 = withSend(services.s3, async (send, command) =>
      command instanceof DeleteObjectsCommand ? failEveryKey(command) : send(command),
    )

    expect(await expireDataExports({ ...services, s3 }, later)).toMatchObject({ expired: [] })
    expect(await hasArchive(services, userId, exportId)).toBe(true)
    expect(await expireDataExports(services, later)).toMatchObject({
      expired: [{ id: exportId, userId }],
    })
    expect(await hasArchive(services, userId, exportId)).toBe(false)
  })

  test("fails an export whose job was lost", async ({ services }) => {
    const { userId } = await signInAs(services)
    const stale = await seedPending(services, userId, new Date(Date.now() - 3 * 60 * 60 * 1000))
    const recent = await seedPending(services, userId)
    const result = await expireDataExports(services)

    expect(result.failed).toEqual([{ id: stale, userId }])

    const rows = await services.db
      .selectFrom("dataExports")
      .select(["id", "status"])
      .where("userId", "=", userId)
      .execute()

    expect(rows).toEqual(
      expect.arrayContaining([
        { id: stale, status: "FAILED" },
        { id: recent, status: "PENDING" },
      ]),
    )
  })
})
