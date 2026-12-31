import { ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3"
import { reapStaleChapterUploads } from "@taiyomoe/queue"
import { getChapterPageKey } from "@taiyomoe/s3"
import { sql } from "kysely"
import { describe, expect } from "vitest"
import { test } from "../setup"

const SEEDED_MEDIA_ID = "4e26b80f-6661-4f5f-93b4-6dfed052bbed"
const SEEDED_UPLOADER_ID = "db852a04-7406-4a6a-87f2-1b494e810a29"
const futureNow = () => new Date(Date.now() + 25 * 60 * 60 * 1000)

describe("reapStaleChapterUploads", () => {
  test("deletes stale PENDING tasks and their staged S3 objects", async ({ services }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()
    const pageId = crypto.randomUUID()
    const stagingKey = `staging/chapters/${chapterId}/${uploadId}/0`

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 95_001,
        language: "en",
        uploaderId: SEEDED_UPLOADER_ID,
      })
      .execute()

    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: stagingKey,
        Body: Buffer.from("fake"),
        ContentType: "image/jpeg",
      }),
    )

    await db
      .insertInto("tasks")
      .values({
        id: taskId,
        type: "UPLOAD_CHAPTER",
        status: "PENDING",
        sessionId: uploadId,
        payload: {
          chapterId,
          mediaId: SEEDED_MEDIA_ID,
          uploadId,
          pages: [{ pageId, stagingKey }],
        },
      })
      .execute()

    const result = await reapStaleChapterUploads({ db, storage }, futureNow())

    expect(result.reaped).toBe(1)

    const remaining = await db
      .selectFrom("tasks")
      .select("id")
      .where("id", "=", taskId)
      .executeTakeFirst()

    expect(remaining).toBeUndefined()
  })

  test("deletes stale FAILED tasks", async ({ services }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 95_002,
        language: "en",
        uploaderId: SEEDED_UPLOADER_ID,
      })
      .execute()

    await db
      .insertInto("tasks")
      .values({
        id: taskId,
        type: "UPLOAD_CHAPTER",
        status: "FAILED",
        sessionId: uploadId,
        payload: { chapterId, mediaId: SEEDED_MEDIA_ID, uploadId, pages: [] },
      })
      .execute()

    const result = await reapStaleChapterUploads({ db, storage }, futureNow())

    expect(result.reaped).toBe(1)

    const remaining = await db
      .selectFrom("tasks")
      .select("id")
      .where("id", "=", taskId)
      .executeTakeFirst()

    expect(remaining).toBeUndefined()
  })

  test("reaps tasks stuck in DOWNLOADING", async ({ services }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()
    const pageId = crypto.randomUUID()
    const pageKey = getChapterPageKey(SEEDED_MEDIA_ID, chapterId, pageId)

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 95_005,
        language: "en",
        uploaderId: SEEDED_UPLOADER_ID,
      })
      .execute()

    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: pageKey,
        Body: Buffer.from("fake"),
        ContentType: "image/jpeg",
      }),
    )

    await db
      .insertInto("tasks")
      .values({
        id: taskId,
        type: "UPLOAD_CHAPTER",
        status: "DOWNLOADING",
        sessionId: uploadId,
        updatedAt: sql`CURRENT_TIMESTAMP - interval '25 hours'`,
        payload: {
          chapterId,
          mediaId: SEEDED_MEDIA_ID,
          uploadId,
          pages: [{ pageId, stagingKey: `staging/chapters/${chapterId}/${uploadId}/0` }],
        },
      })
      .execute()

    const result = await reapStaleChapterUploads({ db, storage })

    expect(result.reaped).toBe(1)

    const remaining = await db
      .selectFrom("tasks")
      .select("id")
      .where("id", "=", taskId)
      .executeTakeFirst()

    expect(remaining).toBeUndefined()

    const listed = await storage.client.send(
      new ListObjectsV2Command({ Bucket: storage.bucket, Prefix: pageKey }),
    )

    expect(listed.Contents ?? []).toHaveLength(0)
  })

  test("keeps processed pages that the chapter references", async ({ services }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()
    const pageId = crypto.randomUUID()
    const pageKey = getChapterPageKey(SEEDED_MEDIA_ID, chapterId, pageId)

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 95_006,
        language: "en",
        uploaderId: SEEDED_UPLOADER_ID,
        pages: [{ id: pageId }],
      })
      .execute()

    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: pageKey,
        Body: Buffer.from("fake"),
        ContentType: "image/jpeg",
      }),
    )

    await db
      .insertInto("tasks")
      .values({
        id: taskId,
        type: "UPLOAD_CHAPTER",
        status: "DOWNLOADING",
        sessionId: uploadId,
        updatedAt: sql`CURRENT_TIMESTAMP - interval '25 hours'`,
        payload: {
          chapterId,
          mediaId: SEEDED_MEDIA_ID,
          uploadId,
          pages: [{ pageId, stagingKey: `staging/chapters/${chapterId}/${uploadId}/0` }],
        },
      })
      .execute()

    const result = await reapStaleChapterUploads({ db, storage })

    expect(result.reaped).toBe(1)

    const listed = await storage.client.send(
      new ListObjectsV2Command({ Bucket: storage.bucket, Prefix: pageKey }),
    )

    expect(listed.Contents).toHaveLength(1)
  })

  test("does not reap recent PENDING tasks when now is not advanced", async ({ services }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 95_003,
        language: "en",
        uploaderId: SEEDED_UPLOADER_ID,
      })
      .execute()

    await db
      .insertInto("tasks")
      .values({
        id: taskId,
        type: "UPLOAD_CHAPTER",
        status: "PENDING",
        sessionId: uploadId,
        payload: { chapterId, mediaId: SEEDED_MEDIA_ID, uploadId, pages: [] },
      })
      .execute()

    const result = await reapStaleChapterUploads({ db, storage }, new Date())

    expect(result.reaped).toBe(0)

    const remaining = await db
      .selectFrom("tasks")
      .select("id")
      .where("id", "=", taskId)
      .executeTakeFirst()

    expect(remaining).toBeDefined()
  })

  test("deletes chapters that never got their pages", async ({ services }) => {
    const { db } = services
    const seed = (
      status: "UPLOADING" | "PENDING" | "PUBLISHED",
      pages: Array<{ id: string }> | null,
    ) =>
      db
        .insertInto("chapters")
        .values({
          mediaId: SEEDED_MEDIA_ID,
          number: 95_100 + Math.random(),
          language: "en",
          uploaderId: SEEDED_UPLOADER_ID,
          status,
          pages,
        })
        .returning("id")
        .executeTakeFirstOrThrow()
        .then((row) => row.id)
    const uploading = await seed("UPLOADING", null)
    const pending = await seed("PENDING", null)
    const processed = await seed("PENDING", [{ id: crypto.randomUUID() }])
    const published = await seed("PUBLISHED", null)
    const recent = await reapStaleChapterUploads(services)
    const later = await reapStaleChapterUploads(services, futureNow())
    const rows = await db
      .selectFrom("chapters")
      .select(["id", "deletedAt"])
      .where("id", "in", [uploading, pending, processed, published])
      .execute()
    const deleted = new Set(rows.filter((row) => row.deletedAt !== null).map((row) => row.id))

    expect(recent.abandoned).toBe(0)
    expect(later.abandoned).toBeGreaterThanOrEqual(2)
    expect([...deleted].sort()).toEqual([uploading, pending].sort())
  })

  test("returns reaped: 0 when there is nothing to reap", async ({ services }) => {
    const { db, storage } = services
    const result = await reapStaleChapterUploads({ db, storage }, new Date())

    expect(result.reaped).toBe(0)
  })
})
