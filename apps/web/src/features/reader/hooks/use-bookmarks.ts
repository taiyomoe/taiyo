import { useQuery } from "@tanstack/react-query"
import { mediaBookmarksQueryOptions, useToggleBookmark } from "@/features/reader/api/page-actions"

export function useBookmarks({
  mediaId,
  chapterId,
  pageId,
}: {
  mediaId: string
  chapterId: string
  pageId: string | undefined
}) {
  const query = useQuery(mediaBookmarksQueryOptions(mediaId))
  const toggle = useToggleBookmark(mediaId)
  const bookmarks = query.data ?? []
  const pending = toggle.isPending ? toggle.variables : undefined
  const bookmarked =
    pending?.chapterId === chapterId && pending.pageId === pageId
      ? pending.bookmarked
      : bookmarks.some((bookmark) => bookmark.chapterId === chapterId && bookmark.pageId === pageId)

  return {
    bookmarks,
    bookmarked,
    toggle: () => {
      if (pageId !== undefined) {
        toggle.mutate({ chapterId, pageId, bookmarked: !bookmarked })
      }
    },
    remove: (target: { chapterId: string; pageId: string }) => {
      toggle.mutate({ ...target, bookmarked: false })
    },
  }
}
