import {
  CopyObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutBucketLifecycleConfigurationCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { log } from "evlog"
import { env } from "./env"
import { DATA_EXPORTS_PREFIX, STAGING_PREFIX } from "./keys"

// DeleteObjects takes at most 1000 keys per call.
const DELETE_BATCH = 1000
const getS3Client = (endpoint = env.S3_ENDPOINT) =>
  new S3Client({
    region: "auto",
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  })

export type Storage = ReturnType<typeof createStorage>

/** The object operations of one bucket. `client` and `bucket` stay reachable for the rest. */
export const createStorage = (client = getS3Client(), bucket = env.S3_BUCKET_NAME) => ({
  client,
  bucket,
  put: async (
    key: string,
    body: Uint8Array,
    { contentType, cacheControl }: { contentType: string; cacheControl?: string },
  ) => {
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ...(cacheControl === undefined ? {} : { CacheControl: cacheControl }),
      }),
    )
  },
  get: async (key: string) => {
    const { Body } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }))

    if (Body === undefined) {
      throw new Error(`${key} has no body`)
    }

    return Body.transformToByteArray()
  },
  /** The size of the object in bytes, read without downloading it. */
  getSize: async (key: string) =>
    (await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))).ContentLength,
  copy: async (from: string, to: string) => {
    await client.send(
      new CopyObjectCommand({ Bucket: bucket, CopySource: `${bucket}/${from}`, Key: to }),
    )
  },
  /**
   * Deletes the objects; absent keys are no-ops. A key that cannot be deleted is logged rather
   * than thrown, since callers delete objects whose rows are already gone, and returned.
   */
  deleteKeys: async (keys: readonly string[]) => {
    const failed: string[] = []

    for (let start = 0; start < keys.length; start += DELETE_BATCH) {
      const batch = keys.slice(start, start + DELETE_BATCH)
      const failures = await client
        .send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: { Objects: batch.map((Key) => ({ Key })) },
          }),
        )
        .then(
          ({ Errors = [] }) =>
            Errors.map(({ Key = "", Code, Message }) => ({
              key: Key,
              error: `${Code ?? "Error"}: ${Message ?? ""}`,
            })),
          (error: unknown) =>
            batch.map((key) => ({
              key,
              error: error instanceof Error ? error.message : String(error),
            })),
        )

      if (failures.length > 0) {
        failed.push(...failures.map(({ key }) => key))
        log.error({ action: "storage.delete", bucket, failures })
      }
    }

    return failed
  },
  listPrefix: async (prefix: string) => {
    const keys: string[] = []
    let token: string | undefined

    do {
      const page = await client.send(
        new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: token }),
      )

      keys.push(
        ...(page.Contents ?? []).flatMap((object) =>
          object.Key === undefined ? [] : [object.Key],
        ),
      )
      token = page.IsTruncated === true ? page.NextContinuationToken : undefined
    } while (token !== undefined && token !== "")

    return keys
  },
})

/** The bucket nobody can read without a signed URL. */
export const createPrivateStorage = (client = getS3Client()) =>
  createStorage(client, env.S3_PRIVATE_BUCKET_NAME)

const presignClient =
  env.S3_PRESIGN_ENDPOINT === undefined ? null : getS3Client(env.S3_PRESIGN_ENDPOINT)

export const getPresignedUploadUrl = (
  { client, bucket }: Storage,
  key: string,
  contentType: string,
  contentLength: number,
  expiresIn: number,
) =>
  getSignedUrl(
    presignClient ?? client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
    }),
    // The presigner leaves both headers unsigned by default, which would let the uploader store
    // any type (text/html included) and any size in the publicly readable bucket.
    { expiresIn, signableHeaders: new Set(["content-type", "content-length"]) },
  )

/** Has the store expire staged uploads that were never processed. */
export const expireStagedUploads = async ({ client, bucket }: Storage, days: number) => {
  await client.send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: bucket,
      LifecycleConfiguration: {
        Rules: [
          {
            ID: "expire-staging",
            Status: "Enabled",
            Filter: { Prefix: STAGING_PREFIX },
            Expiration: { Days: days },
          },
        ],
      },
    }),
  )
}

/** A link that downloads the object as `fileName` for `expiresIn` seconds. */
export const getPresignedDownloadUrl = (
  { client, bucket }: Storage,
  key: string,
  fileName: string,
  expiresIn: number,
) =>
  getSignedUrl(
    presignClient ?? client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${fileName}"`,
      ResponseContentType: "application/zip",
    }),
    { expiresIn },
  )

/**
 * Has the store expire data export archives a day after the expiry job should have deleted them,
 * and drop uploads that never finished.
 */
export const expireDataExports = async ({ client, bucket }: Storage, days: number) => {
  await client.send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: bucket,
      LifecycleConfiguration: {
        Rules: [
          {
            ID: "expire-data-exports",
            Status: "Enabled",
            Filter: { Prefix: DATA_EXPORTS_PREFIX },
            Expiration: { Days: days + 1 },
            AbortIncompleteMultipartUpload: { DaysAfterInitiation: 1 },
          },
        ],
      },
    }),
  )
}
