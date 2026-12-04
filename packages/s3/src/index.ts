import {
  CopyObjectCommand,
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutBucketCorsCommand,
  PutBucketLifecycleConfigurationCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { env } from "./env"

export const getS3Client = (endpoint = env.S3_ENDPOINT) =>
  new S3Client({
    region: "auto",
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  })

export const getS3Bucket = () => env.S3_BUCKET_NAME

/**
 * Deletes the objects in batches of the most one request takes, and returns the keys the store
 * failed to delete: it reports them in the response, not as an error.
 */
export const deleteObjects = async (s3: S3Client, bucket: string, keys: readonly string[]) => {
  const failed: string[] = []

  for (let start = 0; start < keys.length; start += 1000) {
    const { Errors } = await s3.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: keys.slice(start, start + 1000).map((Key) => ({ Key })) },
      }),
    )

    for (const { Key } of Errors ?? []) {
      if (Key !== undefined) {
        failed.push(Key)
      }
    }
  }

  return failed
}

/** The bucket nobody can read without a signed URL. */
export const getS3PrivateBucket = () => env.S3_PRIVATE_BUCKET_NAME

export {
  CopyObjectCommand,
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutBucketCorsCommand,
  PutBucketLifecycleConfigurationCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
}

export const getCoverKey = (mediaId: string, fileName: string) =>
  `medias/${mediaId}/covers/${fileName}`

export const getBannerKey = (mediaId: string, fileName: string) =>
  `medias/${mediaId}/banners/${fileName}`

const presignClient =
  env.S3_PRESIGN_ENDPOINT === undefined ? null : getS3Client(env.S3_PRESIGN_ENDPOINT)

export const getPresignedUploadUrl = (
  s3: S3Client,
  bucket: string,
  key: string,
  contentType: string,
  contentLength: number,
  expiresIn: number,
) =>
  getSignedUrl(
    presignClient ?? s3,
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

export const getDataExportKey = (userId: string, exportId: string) =>
  `data-exports/${userId}/${exportId}.zip`

export const getPresignedDownloadUrl = (
  s3: S3Client,
  bucket: string,
  key: string,
  fileName: string,
  expiresIn: number,
) =>
  getSignedUrl(
    presignClient ?? s3,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${fileName}"`,
      ResponseContentType: "application/zip",
    }),
    { expiresIn },
  )

export const getChapterPageKey = (mediaId: string, chapterId: string, pageId: string) =>
  `medias/${mediaId}/chapters/${chapterId}/${pageId}.jpg`

export const S3_PUBLIC_BASE = env.S3_PUBLIC_URL.replace(/\/+$/, "")

export const getCoverUrl = (mediaId: string, coverId: string, extension: string) =>
  `${S3_PUBLIC_BASE}/${getCoverKey(mediaId, `${coverId}.${extension}`)}`

export const getBannerUrl = (mediaId: string, bannerId: string, extension: string) =>
  `${S3_PUBLIC_BASE}/${getBannerKey(mediaId, `${bannerId}.${extension}`)}`

export const getPublicImageUrl = (key: string) => `${S3_PUBLIC_BASE}/${key}`

/** The key of the user's avatar when Taiyō stores it, null when it comes from a sign-in provider. */
export const getOwnedAvatarKey = (userId: string, image: string | null) => {
  const prefix = `${S3_PUBLIC_BASE}/`

  return image?.startsWith(`${prefix}users/${userId}/avatars/`) === true
    ? image.slice(prefix.length)
    : null
}
