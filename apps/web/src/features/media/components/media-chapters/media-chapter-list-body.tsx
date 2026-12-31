import { stale as staleStyles } from "@taiyomoe/ui/styles/recipes"
import type { MediaChapter } from "@/features/chapters/api/chapters"
import type { ChapterListItem } from "@/features/chapters/components/chapter-list-row"
import { ChapterList, ChapterListSkeleton } from "@/features/chapters/components/chapter-list"
import { MediaChapterListEmpty } from "@/features/media/components/media-chapters/media-chapter-list-empty"

export function MediaChapterListBody({
  chapters,
  skeletonCount,
  stale,
  filtered,
  onClear,
  onToggleRead,
}: {
  chapters: MediaChapter[] | undefined
  skeletonCount: number
  stale: boolean
  filtered: boolean
  onClear: () => void
  onToggleRead: ((chapter: ChapterListItem, read: boolean) => void) | undefined
}) {
  if (chapters === undefined) {
    return <ChapterListSkeleton count={skeletonCount} toggles={onToggleRead !== undefined} />
  }

  if (chapters.length === 0) {
    return <MediaChapterListEmpty filtered={filtered} onClear={onClear} />
  }

  return (
    <ChapterList
      chapters={chapters}
      onToggleRead={onToggleRead}
      sx={[staleStyles.base, stale && staleStyles.dimmed]}
    />
  )
}
