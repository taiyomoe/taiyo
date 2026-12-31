import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { font } from "@taiyomoe/ui/styles/tokens.stylex"
import { CoverSkeleton } from "@/features/media/components/cover"

// The placeholder takes the card's boxes: text lines in the card's own type (`Skeleton text`),
// with both of the lines the title is clamped to, since a row is as tall as its longest title.
const styles = stylex.create({
  card: {
    gap: "0.625rem",
    display: "flex",
    flexDirection: "column",
  },
  cover: {
    width: "100%",
  },
  body: {
    gap: "0.25rem",
    display: "flex",
    flexDirection: "column",
  },
  title: {
    fontSize: "0.9375rem",
    lineHeight: 1.3,
  },
  // The meta line has no line height of its own, so its font decides it, as in the card.
  meta: {
    fontFamily: font.mono,
    fontSize: "0.75rem",
  },
})

export function LibraryCardSkeleton() {
  return (
    <li aria-hidden sx={styles.card}>
      <CoverSkeleton sx={styles.cover} />
      <div sx={styles.body}>
        <div>
          <Skeleton style={{ width: "80%" }} sx={styles.title} text />
          <Skeleton style={{ width: "55%" }} sx={styles.title} text />
        </div>
        <Skeleton style={{ width: "45%" }} sx={styles.meta} text />
      </div>
    </li>
  )
}
