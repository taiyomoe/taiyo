import type { Chapter, Selectable } from "@taiyomoe/db"
import { getChapterPageKey, type Storage } from "@taiyomoe/s3"

export const deleteChapterPages = async (
  storage: Storage,
  chapter: Pick<Selectable<Chapter>, "id" | "mediaId" | "pages">,
) => {
  await storage.deleteKeys(
    (chapter.pages ?? []).map((page) => getChapterPageKey(chapter.mediaId, chapter.id, page.id)),
  )
}
