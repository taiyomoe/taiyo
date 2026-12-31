import type { Sx } from "@taiyomoe/ui/styles/sx"
import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { radius } from "@taiyomoe/ui/styles/tokens.stylex"

const styles = stylex.create({
  skeleton: {
    borderRadius: radius.lg,
    flex: "1",
    minHeight: "12rem",
  },
  // A chart that sizes itself from a minimum height is drawn at that height, so its placeholder is.
  sized: (minHeight: string) => ({
    minHeight,
  }),
})

/**
 * What stands in for a card's content while the overview loads. Give it the height the content
 * renders at (`minHeight`, in pixels) whenever that is known, or the card grows when it arrives.
 */
export function CardSkeleton({ minHeight, sx }: { minHeight?: number; sx?: Sx }) {
  return (
    <Skeleton
      sx={[styles.skeleton, minHeight !== undefined && styles.sized(`${minHeight}px`), sx]}
    />
  )
}
