import { chapterUploadAudit, systemActor } from "@taiyomoe/audit"
import { config } from "@taiyomoe/config"
import {
  awardMetricAchievements,
  type ChapterStatus,
  type DB,
  IMAGE_MIME_TYPES,
} from "@taiyomoe/db"
import { createPermissions, publishesChapter } from "@taiyomoe/permissions"
import { loadActor } from "@taiyomoe/permissions/actor"
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  getChapterPageKey,
  HeadObjectCommand,
  PutObjectCommand,
  type S3Client,
} from "@taiyomoe/s3"
import { sql, type Kysely, type Transaction } from "kysely"
import { filetypeinfo } from "magic-bytes.js"
import sharp from "sharp"
import { env } from "./env"
import { defineJob, defineQueue, type JobContext, type Producer } from "./job"
import {
  type ChapterUploadJobData,
  type ChapterUploadManifest,
  chapterUploadManifestSchema,
} from "./types"

export type ProcessorDeps = { db: Kysely<DB>; s3: S3Client; s3Bucket: string }

// create-chapter only decided `UPLOADING` at creation: the right to publish without review is
// checked again here, since the uploader may have been removed, demoted or banned since.
const uploaderPublishes = async (trx: Transaction<DB>, chapterId: string) => {
  const [chapter, groups] = await Promise.all([
    trx.selectFrom("chapters").select("uploaderId").where("id", "=", chapterId).executeTakeFirst(),
    trx.selectFrom("chapterGroups").select("groupId").where("chapterId", "=", chapterId).execute(),
  ])
  const uploader = chapter === undefined ? null : await loadActor(trx, chapter.uploaderId)

  return (
    uploader !== null &&
    publishesChapter(
      createPermissions(uploader),
      groups.map(({ groupId }) => groupId),
    )
  )
}
const chapterReferencesManifest = async (
  db: Kysely<DB>,
  { chapterId, pages }: ChapterUploadManifest,
) => {
  const chapter = await db
    .selectFrom("chapters")
    .select("pages")
    .where("id", "=", chapterId)
    .executeTakeFirst()
  const referenced = new Set((chapter?.pages ?? []).map(({ id }) => id))

  return pages.some(({ pageId }) => referenced.has(pageId))
}
const deleteProcessedPages = (
  { s3, s3Bucket }: ProcessorDeps,
  { mediaId, chapterId, pages }: ChapterUploadManifest,
) =>
  s3.send(
    new DeleteObjectsCommand({
      Bucket: s3Bucket,
      Delete: {
        Objects: pages.map(({ pageId }) => ({
          Key: getChapterPageKey(mediaId, chapterId, pageId),
        })),
      },
    }),
  )

export const transcodeChapterPage = async (pageId: string, buffer: Buffer) => {
  if (buffer.byteLength > config.images.maxChapterPageSizeBytes) {
    throw new Error(`page ${pageId} exceeds max size`)
  }

  const isImage = filetypeinfo(Array.from(buffer.subarray(0, 100))).some(
    (ft) => ft.mime !== undefined && ft.mime in IMAGE_MIME_TYPES,
  )

  if (!isImage) {
    throw new Error(`page ${pageId} is not a valid image`)
  }

  return sharp(buffer, { limitInputPixels: config.images.maxChapterPageDecodedPixels })
    .rotate()
    .jpeg({ quality: config.images.chapterPageQuality, progressive: true })
    .toBuffer()
}

export const processChapterUpload = async (
  deps: ProcessorDeps,
  { taskId }: ChapterUploadJobData,
  { isFinalAttempt }: JobContext,
) => {
  const { db, s3, s3Bucket } = deps
  const task = await db
    .selectFrom("tasks")
    .selectAll()
    .where("id", "=", taskId)
    .where("type", "=", "UPLOAD_CHAPTER")
    .executeTakeFirst()

  if (!task || task.status === "FINISHED") {
    return undefined
  }

  let manifest: ChapterUploadManifest | undefined
  let pagesCommitted = false

  try {
    await db
      .updateTable("tasks")
      .set({ status: "DOWNLOADING", updatedAt: sql`CURRENT_TIMESTAMP` })
      .where("id", "=", taskId)
      .execute()

    manifest = chapterUploadManifestSchema.parse(task.payload)

    for (const { pageId, stagingKey } of manifest.pages) {
      const { ContentLength } = await s3.send(
        new HeadObjectCommand({ Bucket: s3Bucket, Key: stagingKey }),
      )

      if (ContentLength === undefined || ContentLength > config.images.maxChapterPageSizeBytes) {
        throw new Error(`page ${pageId} exceeds max size`)
      }

      const obj = await s3.send(new GetObjectCommand({ Bucket: s3Bucket, Key: stagingKey }))

      if (obj.Body === undefined) {
        throw new Error(`page ${pageId} has no body`)
      }

      const processed = await transcodeChapterPage(
        pageId,
        Buffer.from(await obj.Body.transformToByteArray()),
      )

      await s3.send(
        new PutObjectCommand({
          Bucket: s3Bucket,
          Key: getChapterPageKey(manifest.mediaId, manifest.chapterId, pageId),
          Body: processed,
          ContentType: "image/jpeg",
        }),
      )
    }

    const { chapterId, pages } = manifest
    // Publishing moves the uploader's chapters uploaded: their achievements follow in the same
    // transaction.
    const attached = await db.transaction().execute(async (trx) => {
      const publishes = sql.lit(await uploaderPublishes(trx, chapterId))
      const row = await trx
        .updateTable("chapters")
        .set({
          pages: pages.map(({ pageId }) => ({ id: pageId })),
          status: sql<ChapterStatus>`case
          when "status" <> 'UPLOADING' then "status"
          when not ${publishes} then 'PENDING'::"ChapterStatus"
          when "publishAt" > (CURRENT_TIMESTAMP at time zone 'UTC') then 'SCHEDULED'::"ChapterStatus"
          else 'PUBLISHED'::"ChapterStatus"
        end`,
          createdAt: sql<Date>`case
          when "status" <> 'UPLOADING' then "createdAt"
          when not ${publishes} then "createdAt"
          when "publishAt" > (CURRENT_TIMESTAMP at time zone 'UTC') then "createdAt"
          else CURRENT_TIMESTAMP
        end`,
        })
        .where("id", "=", chapterId)
        .where("deletedAt", "is", null)
        .where("status", "!=", "REJECTED")
        .where(sql<boolean>`("pages" is null or cardinality("pages") = 0)`)
        .returning(["id", "uploaderId", "status"])
        .executeTakeFirst()

      if (row?.status === "PUBLISHED") {
        await awardMetricAchievements(trx, row.uploaderId)
      }

      return row
    })

    if (attached === undefined && !(await chapterReferencesManifest(db, manifest))) {
      const live = await db
        .selectFrom("chapters")
        .select("id")
        .where("id", "=", manifest.chapterId)
        .where("deletedAt", "is", null)
        .where("status", "!=", "REJECTED")
        .executeTakeFirst()

      if (live !== undefined) {
        throw new Error(`chapter ${manifest.chapterId} already has pages`)
      }

      await deleteProcessedPages(deps, manifest)
    }

    pagesCommitted = true

    await db
      .updateTable("tasks")
      .set({ status: "FINISHED", updatedAt: sql`CURRENT_TIMESTAMP` })
      .where("id", "=", taskId)
      .execute()

    await s3
      .send(
        new DeleteObjectsCommand({
          Bucket: s3Bucket,
          Delete: { Objects: manifest.pages.map(({ stagingKey }) => ({ Key: stagingKey })) },
        }),
      )
      .catch(() => {})

    return {
      chapterId: manifest.chapterId,
      mediaId: manifest.mediaId,
      pageCount: manifest.pages.length,
    }
  } catch (err) {
    if (!isFinalAttempt) {
      throw err
    }

    await db
      .updateTable("tasks")
      .set({ status: "FAILED", updatedAt: sql`CURRENT_TIMESTAMP` })
      .where("id", "=", taskId)
      .execute()

    if (
      manifest !== undefined &&
      !pagesCommitted &&
      !(await chapterReferencesManifest(db, manifest))
    ) {
      await deleteProcessedPages(deps, manifest).catch(() => {})
    }

    throw err
  }
}

export const chapterUploadJob = defineJob({
  queue: defineQueue("chapter-upload", {
    concurrency: env.CHAPTER_PROCESSING_CONCURRENCY,
    options: {
      attempts: 3,
      backoff: { type: "exponential", delay: 5_000 },
      removeOnComplete: { age: 3_600, count: 1_000 },
      removeOnFail: { age: 24 * 3_600 },
    },
  }),
  name: "process",
  id: ({ taskId }: ChapterUploadJobData) => taskId,
  run: processChapterUpload,
  audit: { actor: systemActor("chapter-upload-worker"), action: chapterUploadAudit.PROCESS },
})

export type ChapterUploadProducer = Producer<ChapterUploadJobData>
