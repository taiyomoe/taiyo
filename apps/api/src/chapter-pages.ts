import type { S3Client } from "@aws-sdk/client-s3"
import type { Chapter, Selectable } from "@taiyomoe/db"
import { deleteObjects, getChapterPageKey } from "@taiyomoe/s3"

export const deleteChapterPages = async (
  { s3, s3Bucket }: { s3: S3Client; s3Bucket: string },
  chapter: Pick<Selectable<Chapter>, "id" | "mediaId" | "pages">,
) => {
  const keys = (chapter.pages ?? []).map((page) =>
    getChapterPageKey(chapter.mediaId, chapter.id, page.id),
  )

  await deleteObjects(s3, s3Bucket, keys)
}
