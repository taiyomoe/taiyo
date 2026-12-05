import * as stylex from "@stylexjs/stylex"
import { Sheet, SheetPanel, SheetPopup, SheetTitle } from "@taiyomoe/ui/components/ui/sheet"
import { useState } from "react"
import { CommentSection } from "@/features/comments/components/comment-section"
import { useWideScreen } from "@/features/reader/hooks/use-wide-screen"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  popup: {
    outlineStyle: "none",
    maxWidth: "38rem",
  },
  bottom: {
    maxHeight: "88dvh",
  },
  title: {
    margin: "-1px",
    padding: 0,
    borderWidth: 0,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    position: "absolute",
    whiteSpace: "nowrap",
    height: 1,
    width: 1,
  },
  panel: {
    paddingTop: "3.25rem",
  },
})

export function ReaderCommentsSheet({
  open,
  onOpenChange,
  chapterId,
  chapterLabel,
  linkedCommentId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  chapterId: string
  chapterLabel: string
  linkedCommentId: string | null
}) {
  const wide = useWideScreen()
  // The thread mounts when the sheet first opens and stays until the sheet has slid away:
  // dropping it as soon as `open` turns false would empty a bottom sheet and shrink it to
  // nothing mid-exit.
  const [mounted, setMounted] = useState(open)

  if (open && !mounted) {
    setMounted(true)
  }

  return (
    <Sheet
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) {
          setMounted(false)
        }
      }}
      open={open}
    >
      <SheetPopup side={wide ? "right" : "bottom"} sx={[styles.popup, !wide && styles.bottom]}>
        <SheetTitle sx={styles.title}>
          {m.reader_comments_title({ chapter: chapterLabel })}
        </SheetTitle>
        <SheetPanel sx={styles.panel}>
          {mounted ? (
            <CommentSection
              linkedCommentId={linkedCommentId}
              target={{ type: "CHAPTER", id: chapterId }}
              title={m.reader_comments_heading()}
            />
          ) : null}
        </SheetPanel>
      </SheetPopup>
    </Sheet>
  )
}
