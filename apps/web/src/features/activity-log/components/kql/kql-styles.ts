import * as stylex from "@stylexjs/stylex"
import { breakpoints, font } from "@taiyomoe/ui/styles/tokens.stylex"

export const kqlStyles = stylex.create({
  text: {
    margin: 0,
    borderWidth: 0,
    paddingBlock: "0.5625rem",
    paddingInline: 0,
    fontFamily: font.mono,
    // iOS zooms into a field under 16px when it takes focus, and does not zoom back out. The
    // highlight layer shares these metrics, so it stays aligned with the caret at either size.
    fontSize: {
      default: "1rem",
      [breakpoints.smFine]: "0.875rem",
    },
    fontVariantLigatures: "none",
    letterSpacing: "normal",
    lineHeight: "1.5rem",
    overflowWrap: "anywhere",
    tabSize: 2,
    whiteSpace: "pre-wrap",
  },
})
