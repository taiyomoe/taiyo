import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { range } from "remeda"
import { commentStyles } from "@/features/comments/components/comment-styles"

const styles = stylex.create({
  list: {
    display: "flex",
    flexDirection: "column",
  },
  avatar: {
    borderRadius: radius.full,
  },
  // Each placeholder is as tall as the line it stands in for: a text line in the 0.9375rem type of
  // the author's name, two lines of comment text in its 0.9375rem type at a 1.6 line height, and a
  // box as tall as the row of `xs` action buttons. A loaded comment then takes the same height as
  // its placeholder instead of pushing the thread down.
  name: {
    fontSize: "0.9375rem",
    width: "8rem",
  },
  text: {
    fontSize: "0.9375rem",
    lineHeight: 1.6,
  },
  line: {
    width: "min(26rem, 85%)",
  },
  short: {
    width: "min(14rem, 55%)",
  },
  actionsSlot: {
    alignItems: "center",
    display: "flex",
    height: { default: "1.75rem", [breakpoints.sm]: "1.5rem" },
  },
  actions: {
    height: "0.75rem",
    width: "5rem",
  },
})

export function CommentSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden sx={styles.list}>
      {range(0, count).map((index) => (
        <div key={index} sx={commentStyles.item}>
          <Skeleton sx={[commentStyles.avatar, styles.avatar]} />
          <div sx={commentStyles.body}>
            <Skeleton sx={styles.name} text />
            <div>
              <Skeleton sx={[styles.text, styles.line]} text />
              <Skeleton sx={[styles.text, styles.short]} text />
            </div>
            <span sx={styles.actionsSlot}>
              <Skeleton sx={styles.actions} />
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
