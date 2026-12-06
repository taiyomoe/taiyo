import type { Sx } from "@taiyomoe/ui/styles/sx"
import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { range } from "remeda"
import {
  type ChapterListItem,
  ChapterListRow,
} from "@/features/chapters/components/chapter-list-row"
import { chapterListStyles } from "@/features/chapters/components/chapter-list-styles"

const styles = stylex.create({
  chapters: {
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  // Each placeholder is as tall as the line it stands in for: a text line in the label's
  // 0.875rem type, or its 1.5rem read toggle when that is taller; text lines in the 0.8125rem type
  // of the time, groups and uploader name; the uploader's avatar. The list then keeps its height
  // when the rows arrive instead of growing by a few pixels per row.
  skeletonLabel: {
    fontSize: "0.875rem",
    gridColumnEnd: "label",
    gridColumnStart: "label",
    gridRowEnd: "label",
    gridRowStart: "label",
    width: "min(16rem, 80%)",
  },
  skeletonLabelToggle: {
    minHeight: "1.5rem",
  },
  skeletonTime: {
    fontSize: "0.8125rem",
    gridColumnEnd: "time",
    gridColumnStart: "time",
    gridRowEnd: "time",
    gridRowStart: "time",
    justifySelf: "end",
    width: "4.5rem",
  },
  skeletonGroups: {
    fontSize: "0.8125rem",
    gridColumnEnd: "groups",
    gridColumnStart: "groups",
    gridRowEnd: "groups",
    gridRowStart: "groups",
    width: "min(9rem, 50%)",
  },
  skeletonUploader: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
    fontSize: "0.8125rem",
    gridColumnEnd: "uploader",
    gridColumnStart: "uploader",
    gridRowEnd: "uploader",
    gridRowStart: "uploader",
    justifySelf: { [breakpoints.md]: "end", default: "start" },
    minWidth: 0,
  },
  skeletonAvatar: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: "1.375rem",
    width: "1.375rem",
  },
  skeletonUploaderName: {
    width: "5.5rem",
  },
})

export function ChapterList({
  chapters,
  sx,
  onToggleRead,
}: {
  chapters: ChapterListItem[]
  sx?: Sx
  onToggleRead?: ((chapter: ChapterListItem, read: boolean) => void) | undefined
}) {
  return (
    <ul sx={[styles.chapters, sx]}>
      {chapters.map((chapter) => (
        <ChapterListRow key={chapter.id} chapter={chapter} onToggleRead={onToggleRead} />
      ))}
    </ul>
  )
}

export function ChapterListSkeleton({
  count,
  toggles = false,
  sx,
}: {
  count: number
  /** Whether the rows it stands in for start with a read toggle, which makes the label taller. */
  toggles?: boolean
  sx?: Sx
}) {
  return (
    <ul aria-hidden sx={[styles.chapters, sx]}>
      {range(0, count).map((index) => (
        <li key={index} sx={chapterListStyles.chapter}>
          <Skeleton sx={[styles.skeletonLabel, toggles && styles.skeletonLabelToggle]} text />
          <Skeleton sx={styles.skeletonTime} text />
          <Skeleton sx={styles.skeletonGroups} text />
          <span sx={styles.skeletonUploader}>
            <Skeleton sx={styles.skeletonAvatar} />
            <Skeleton sx={styles.skeletonUploaderName} text />
          </span>
        </li>
      ))}
    </ul>
  )
}
