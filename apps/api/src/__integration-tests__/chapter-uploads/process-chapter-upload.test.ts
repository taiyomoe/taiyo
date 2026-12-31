import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3"
import { config } from "@taiyomoe/config"
import { sql } from "@taiyomoe/db"
import { processChapterUpload } from "@taiyomoe/queue"
import { getChapterPageKey } from "@taiyomoe/s3"
import sharp from "sharp"
import { describe, expect, vi } from "vitest"
import type { Services } from "../../services"
import { signInAs } from "../helpers/auth"
import { seedGroup, seedMembership } from "../helpers/seed"
import { test } from "../setup"

const SEEDED_MEDIA_ID = "4e26b80f-6661-4f5f-93b4-6dfed052bbed"
const SEEDED_UPLOADER_ID = "db852a04-7406-4a6a-87f2-1b494e810a29"
const SEEDED_CHAPTER_WITH_PAGES_ID = "13548c83-8d1a-4163-8830-c8f16fcd2eb7"
const makeTinyJpeg = async () =>
  sharp({
    create: { width: 4, height: 4, channels: 3, background: { r: 100, g: 150, b: 200 } },
  })
    .jpeg()
    .toBuffer()
const seedStagedUpload = async ({ db, storage }: Services, number: number, page?: Buffer) => {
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
      number,
      language: "en",
      uploaderId: SEEDED_UPLOADER_ID,
    })
    .execute()

  await storage.client.send(
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: stagingKey,
      Body: page ?? (await makeTinyJpeg()),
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

  return {
    chapterId,
    taskId,
    pageId,
    stagingKey,
    pageKey: getChapterPageKey(SEEDED_MEDIA_ID, chapterId, pageId),
  }
}
const readUploadState = async (
  { db, storage }: Services,
  { chapterId, taskId, pageKey }: { chapterId: string; taskId: string; pageKey: string },
) => {
  const task = await db
    .selectFrom("tasks")
    .select(["status"])
    .where("id", "=", taskId)
    .executeTakeFirstOrThrow()
  const chapter = await db
    .selectFrom("chapters")
    .select(["pages"])
    .where("id", "=", chapterId)
    .executeTakeFirstOrThrow()
  const listed = await storage.client.send(
    new ListObjectsV2Command({ Bucket: storage.bucket, Prefix: pageKey }),
  )

  return { status: task.status, pages: chapter.pages, pageObjects: listed.Contents ?? [] }
}
const stageAndProcess = async (
  { db, storage }: Services,
  {
    status,
    number,
    uploaderId,
    scheduled = false,
    groupIds = [],
  }: {
    status: "UPLOADING" | "PENDING"
    number: number
    uploaderId: string
    scheduled?: boolean
    groupIds?: string[]
  },
) => {
  const chapterId = crypto.randomUUID()
  const uploadId = crypto.randomUUID()
  const taskId = crypto.randomUUID()
  const stagingKey = `staging/chapters/${chapterId}/${uploadId}/0`

  await db
    .insertInto("chapters")
    .values({
      id: chapterId,
      mediaId: SEEDED_MEDIA_ID,
      number,
      language: "en",
      uploaderId,
      status,
      createdAt: sql<Date>`now() at time zone 'UTC' - interval '1 day'`,
      publishAt: scheduled ? sql<Date>`now() at time zone 'UTC' + interval '1 day'` : null,
    })
    .execute()
  await storage.client.send(
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: stagingKey,
      Body: await makeTinyJpeg(),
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
        pages: [{ pageId: crypto.randomUUID(), stagingKey }],
      },
    })
    .execute()

  if (groupIds.length > 0) {
    await db
      .insertInto("chapterGroups")
      .values(groupIds.map((groupId) => ({ chapterId, groupId })))
      .execute()
  }

  await processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true })

  return db
    .selectFrom("chapters")
    .select([
      "status",
      sql<boolean>`"createdAt" > now() at time zone 'UTC' - interval '1 hour'`.as("fresh"),
    ])
    .where("id", "=", chapterId)
    .executeTakeFirstOrThrow()
}

describe("processChapterUpload", () => {
  test("downloads staged pages, compresses them, writes final objects, and marks task FINISHED", async ({
    services,
  }) => {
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
        number: 96_001,
        language: "en",
        uploaderId: SEEDED_UPLOADER_ID,
      })
      .execute()

    const jpegBuf = await makeTinyJpeg()

    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: stagingKey,
        Body: jpegBuf,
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

    await processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true })

    const task = await db
      .selectFrom("tasks")
      .select(["status"])
      .where("id", "=", taskId)
      .executeTakeFirstOrThrow()

    expect(task.status).toBe("FINISHED")

    const chapter = await db
      .selectFrom("chapters")
      .select(["pages"])
      .where("id", "=", chapterId)
      .executeTakeFirstOrThrow()

    expect(chapter.pages).toHaveLength(1)
    expect(chapter.pages?.[0]?.id).toBe(pageId)

    const finalKey = `medias/${SEEDED_MEDIA_ID}/chapters/${chapterId}/${pageId}.jpg`
    const listed = await storage.client.send(
      new ListObjectsV2Command({ Bucket: storage.bucket, Prefix: finalKey }),
    )

    expect(listed.Contents).toHaveLength(1)

    const stored = await storage.client.send(
      new GetObjectCommand({ Bucket: storage.bucket, Key: finalKey }),
    )
    const bytes = await stored.Body?.transformToByteArray()

    expect((await sharp(Buffer.from(bytes ?? [])).metadata()).isProgressive).toBe(true)
  })

  test("publishes an uploading chapter as just released, schedules it, or keeps a submission pending", async ({
    services,
  }) => {
    const { userId: uploaderId } = await signInAs(services, { role: "UPLOADER" })
    const stage = (status: "UPLOADING" | "PENDING", number: number, scheduled = false) =>
      stageAndProcess(services, { status, number, scheduled, uploaderId })

    expect(await stage("UPLOADING", 96_101)).toEqual({ status: "PUBLISHED", fresh: true })
    expect(await stage("PENDING", 96_102)).toEqual({ status: "PENDING", fresh: false })
    expect(await stage("UPLOADING", 96_103, true)).toEqual({ status: "SCHEDULED", fresh: false })
    expect(await stage("PENDING", 96_104, true)).toEqual({ status: "PENDING", fresh: false })
  })

  test("sends an uploading chapter to review when its uploader can no longer publish it", async ({
    services,
  }) => {
    const { db } = services
    const owner = await signInAs(services)
    const member = await signInAs(services)
    const groupId = await seedGroup(services, owner.userId, `Scans ${crypto.randomUUID()}`)
    const otherGroupId = await seedGroup(services, owner.userId, `Scans ${crypto.randomUUID()}`)

    await seedMembership(services, {
      groupId,
      userId: member.userId,
      permissions: ["UPLOAD_CHAPTERS"],
    })

    const stage = (number: number, groupIds: string[]) =>
      stageAndProcess(services, {
        status: "UPLOADING",
        number,
        uploaderId: member.userId,
        groupIds,
      })

    expect(await stage(96_201, [groupId])).toMatchObject({ status: "PUBLISHED" })
    expect(await stage(96_202, [otherGroupId])).toMatchObject({ status: "PENDING" })
    expect(await stage(96_203, [])).toMatchObject({ status: "PENDING" })

    await db
      .deleteFrom("groupMemberships")
      .where("groupId", "=", groupId)
      .where("userId", "=", member.userId)
      .execute()

    expect(await stage(96_204, [groupId])).toMatchObject({ status: "PENDING" })
  })

  test("publishes an intern's chapter, and sends it to review once they are demoted", async ({
    services,
  }) => {
    const intern = await signInAs(services, { role: "UPLOADER_INTERN" })
    const stage = (number: number) =>
      stageAndProcess(services, { status: "UPLOADING", number, uploaderId: intern.userId })

    expect(await stage(96_301)).toMatchObject({ status: "PUBLISHED" })

    await services.db
      .updateTable("users")
      .set({ role: "USER" })
      .where("id", "=", intern.userId)
      .execute()

    expect(await stage(96_302)).toMatchObject({ status: "PENDING" })
  })

  test("sends a banned uploader's chapter to review until the ban expires", async ({
    services,
  }) => {
    const { userId: uploaderId } = await signInAs(services, { role: "UPLOADER" })
    const ban = (banExpires: Date | null) =>
      services.db
        .updateTable("users")
        .set({ banned: true, banExpires })
        .where("id", "=", uploaderId)
        .execute()
    const stage = (number: number) =>
      stageAndProcess(services, { status: "UPLOADING", number, uploaderId })

    await ban(null)

    expect(await stage(96_401)).toMatchObject({ status: "PENDING" })

    await ban(new Date(Date.now() + 24 * 60 * 60 * 1000))

    expect(await stage(96_402)).toMatchObject({ status: "PENDING" })

    await ban(new Date("2000-01-01T00:00:00Z"))

    expect(await stage(96_403)).toMatchObject({ status: "PUBLISHED" })
  })

  test("sends an owner's chapter to review once their group is deleted", async ({ services }) => {
    const owner = await signInAs(services)
    const groupId = await seedGroup(services, owner.userId, `Scans ${crypto.randomUUID()}`)

    await seedMembership(services, { groupId, userId: owner.userId, role: "OWNER" })

    const stage = (number: number) =>
      stageAndProcess(services, {
        status: "UPLOADING",
        number,
        uploaderId: owner.userId,
        groupIds: [groupId],
      })

    expect(await stage(96_501)).toMatchObject({ status: "PUBLISHED" })

    await services.db
      .updateTable("groups")
      .set({ deletedAt: new Date() })
      .where("id", "=", groupId)
      .execute()

    expect(await stage(96_502)).toMatchObject({ status: "PENDING" })
  })

  test("leaves rejected and withdrawn chapters without pages and removes the processed files", async ({
    services,
  }) => {
    const { db, storage } = services

    for (const state of ["REJECTED", "WITHDRAWN"] as const) {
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
          number: 96_002,
          language: "en",
          uploaderId: SEEDED_UPLOADER_ID,
          status: state === "REJECTED" ? "REJECTED" : "PENDING",
          deletedAt: state === "WITHDRAWN" ? new Date() : null,
        })
        .execute()
      await storage.client.send(
        new PutObjectCommand({
          Bucket: storage.bucket,
          Key: stagingKey,
          Body: await makeTinyJpeg(),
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

      await processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true })

      const chapter = await db
        .selectFrom("chapters")
        .select(["pages"])
        .where("id", "=", chapterId)
        .executeTakeFirstOrThrow()
      const listed = await storage.client.send(
        new ListObjectsV2Command({
          Bucket: storage.bucket,
          Prefix: `medias/${SEEDED_MEDIA_ID}/chapters/${chapterId}/`,
        }),
      )

      expect({ state, pages: chapter.pages, files: listed.Contents ?? [] }).toEqual({
        state,
        pages: null,
        files: [],
      })
    }
  })

  test("marks task FAILED and rethrows when a staged page is missing from S3", async ({
    services,
  }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()
    const pageId = crypto.randomUUID()

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 96_002,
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
        payload: {
          chapterId,
          mediaId: SEEDED_MEDIA_ID,
          uploadId,
          pages: [{ pageId, stagingKey: `staging/chapters/${chapterId}/${uploadId}/missing` }],
        },
      })
      .execute()

    await expect(
      processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true }),
    ).rejects.toThrow(Error)

    const task = await db
      .selectFrom("tasks")
      .select(["status"])
      .where("id", "=", taskId)
      .executeTakeFirstOrThrow()

    expect(task.status).toBe("FAILED")
  })

  test("refuses a page that decodes to more pixels than the limit", async ({ services }) => {
    const { db, storage } = services
    const side = Math.ceil(Math.sqrt(config.images.maxChapterPageDecodedPixels)) + 1
    const page = await sharp({
      create: { width: side, height: side, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .png()
      .toBuffer()
    const { taskId } = await seedStagedUpload(services, 96_301, page)

    await expect(
      processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true }),
    ).rejects.toThrow("pixel limit")

    const task = await db
      .selectFrom("tasks")
      .select(["status"])
      .where("id", "=", taskId)
      .executeTakeFirstOrThrow()

    expect(task.status).toBe("FAILED")
  })

  test("leaves status untouched and rethrows on a non-final attempt", async ({ services }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()
    const pageId = crypto.randomUUID()

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 96_003,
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
        payload: {
          chapterId,
          mediaId: SEEDED_MEDIA_ID,
          uploadId,
          pages: [{ pageId, stagingKey: `staging/chapters/${chapterId}/${uploadId}/missing` }],
        },
      })
      .execute()

    await expect(
      processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: false }),
    ).rejects.toThrow(Error)

    const task = await db
      .selectFrom("tasks")
      .select(["status"])
      .where("id", "=", taskId)
      .executeTakeFirstOrThrow()

    expect(task.status).toBe("DOWNLOADING")
  })

  test("deletes already-processed pages when the final attempt fails", async ({ services }) => {
    const { db, storage } = services
    const chapterId = crypto.randomUUID()
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()
    const stagingKey = `staging/chapters/${chapterId}/${uploadId}/0`

    await db
      .insertInto("chapters")
      .values({
        id: chapterId,
        mediaId: SEEDED_MEDIA_ID,
        number: 96_004,
        language: "en",
        uploaderId: SEEDED_UPLOADER_ID,
      })
      .execute()

    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: stagingKey,
        Body: await makeTinyJpeg(),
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
          pages: [
            { pageId: crypto.randomUUID(), stagingKey },
            {
              pageId: crypto.randomUUID(),
              stagingKey: `staging/chapters/${chapterId}/${uploadId}/missing`,
            },
          ],
        },
      })
      .execute()

    await expect(
      processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true }),
    ).rejects.toThrow(Error)

    const listed = await storage.client.send(
      new ListObjectsV2Command({
        Bucket: storage.bucket,
        Prefix: `medias/${SEEDED_MEDIA_ID}/chapters/${chapterId}/`,
      }),
    )

    expect(listed.Contents ?? []).toHaveLength(0)

    const chapter = await db
      .selectFrom("chapters")
      .select(["pages"])
      .where("id", "=", chapterId)
      .executeTakeFirstOrThrow()

    expect(chapter.pages).toBeNull()
  })

  test(
    "fails without downloading when a staged page is over the size limit",
    { timeout: 30_000 },
    async ({ services }) => {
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
          number: 96_005,
          language: "en",
          uploaderId: SEEDED_UPLOADER_ID,
        })
        .execute()

      await storage.client.send(
        new PutObjectCommand({
          Bucket: storage.bucket,
          Key: stagingKey,
          Body: Buffer.alloc(config.images.maxChapterPageSizeBytes + 1),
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

      const send = vi.spyOn(storage.client, "send")

      try {
        await expect(
          processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true }),
        ).rejects.toThrow("exceeds max size")

        const sentFor = (command: typeof GetObjectCommand | typeof HeadObjectCommand) =>
          send.mock.calls.filter(
            ([sent]) =>
              sent instanceof command &&
              sent.input.Bucket === storage.bucket &&
              sent.input.Key === stagingKey,
          )

        expect(sentFor(HeadObjectCommand)).toHaveLength(1)
        expect(sentFor(GetObjectCommand)).toHaveLength(0)
      } finally {
        send.mockRestore()
      }

      const task = await db
        .selectFrom("tasks")
        .select(["status"])
        .where("id", "=", taskId)
        .executeTakeFirstOrThrow()

      expect(task.status).toBe("FAILED")
    },
  )

  test("does not overwrite pages written by another upload", async ({ services }) => {
    const { db, storage } = services
    const chapterId = SEEDED_CHAPTER_WITH_PAGES_ID
    const uploadId = crypto.randomUUID()
    const taskId = crypto.randomUUID()
    const pageId = crypto.randomUUID()
    const stagingKey = `staging/chapters/${chapterId}/${uploadId}/0`
    const before = await db
      .selectFrom("chapters")
      .select(["mediaId", "pages"])
      .where("id", "=", chapterId)
      .executeTakeFirstOrThrow()

    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: stagingKey,
        Body: await makeTinyJpeg(),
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
          mediaId: before.mediaId,
          uploadId,
          pages: [{ pageId, stagingKey }],
        },
      })
      .execute()

    await expect(
      processChapterUpload({ db, storage }, { taskId }, { isFinalAttempt: true }),
    ).rejects.toThrow("already has pages")

    const after = await db
      .selectFrom("chapters")
      .select(["pages"])
      .where("id", "=", chapterId)
      .executeTakeFirstOrThrow()

    expect(after.pages).toEqual(before.pages)

    const listed = await storage.client.send(
      new ListObjectsV2Command({
        Bucket: storage.bucket,
        Prefix: getChapterPageKey(before.mediaId, chapterId, pageId),
      }),
    )

    expect(listed.Contents ?? []).toHaveLength(0)
  })

  test("keeps committed pages when a finished task is redelivered", async ({ services }) => {
    const { db, storage } = services
    const upload = await seedStagedUpload(services, 96_006)

    await processChapterUpload({ db, storage }, { taskId: upload.taskId }, { isFinalAttempt: true })
    await processChapterUpload({ db, storage }, { taskId: upload.taskId }, { isFinalAttempt: true })

    const state = await readUploadState(services, upload)

    expect(state.status).toBe("FINISHED")
    expect(state.pages).toEqual([{ id: upload.pageId }])
    expect(state.pageObjects).toHaveLength(1)
  })

  test("finishes when an earlier attempt committed the pages but never marked the task FINISHED", async ({
    services,
  }) => {
    const { db, storage } = services
    const upload = await seedStagedUpload(services, 96_007)

    await processChapterUpload({ db, storage }, { taskId: upload.taskId }, { isFinalAttempt: true })
    await db
      .updateTable("tasks")
      .set({ status: "DOWNLOADING" })
      .where("id", "=", upload.taskId)
      .execute()
    await storage.client.send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: upload.stagingKey,
        Body: await makeTinyJpeg(),
        ContentType: "image/jpeg",
      }),
    )

    await processChapterUpload({ db, storage }, { taskId: upload.taskId }, { isFinalAttempt: true })

    const state = await readUploadState(services, upload)

    expect(state.status).toBe("FINISHED")
    expect(state.pages).toEqual([{ id: upload.pageId }])
    expect(state.pageObjects).toHaveLength(1)
  })

  test("keeps committed pages when a redelivered final attempt fails", async ({ services }) => {
    const { db, storage } = services
    const upload = await seedStagedUpload(services, 96_008)

    await processChapterUpload({ db, storage }, { taskId: upload.taskId }, { isFinalAttempt: true })
    await db
      .updateTable("tasks")
      .set({ status: "DOWNLOADING" })
      .where("id", "=", upload.taskId)
      .execute()

    await expect(
      processChapterUpload({ db, storage }, { taskId: upload.taskId }, { isFinalAttempt: true }),
    ).rejects.toThrow(Error)

    const state = await readUploadState(services, upload)

    expect(state.status).toBe("FAILED")
    expect(state.pages).toEqual([{ id: upload.pageId }])
    expect(state.pageObjects).toHaveLength(1)
  })

  test("returns silently when task does not exist", async ({ services }) => {
    const { db, storage } = services

    await expect(
      processChapterUpload(
        { db, storage },
        { taskId: crypto.randomUUID() },
        { isFinalAttempt: true },
      ),
    ).resolves.toBeUndefined()
  })
})
