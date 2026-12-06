import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"

const styles = stylex.create({
  figure: {
    gap: "0.125rem",
    alignItems: "flex-end",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  figureValue: {
    fontSize: "1.75rem",
    // The figure changes with the range: fixed-width digits keep it from resizing the header.
    fontVariantNumeric: "tabular-nums",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1,
  },
  // A line in the value's type, so the header is already the width and height it ends up at.
  skeleton: {
    width: "4.5rem",
  },
})

/** The headline number of a card, or its placeholder while `value` is undefined. */
export function CardFigure({
  value,
  children,
}: {
  value: string | undefined
  children?: ReactNode
}) {
  return (
    <div sx={styles.figure}>
      {value === undefined ? (
        <Skeleton sx={[styles.figureValue, styles.skeleton]} text />
      ) : (
        <span sx={styles.figureValue}>{value}</span>
      )}
      {children}
    </div>
  )
}
