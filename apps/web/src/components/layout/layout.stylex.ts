import * as stylex from "@stylexjs/stylex"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"

export const layout = stylex.defineVars({
  // The root viewport is `viewport-fit=cover`, so a phone held sideways lays the page under its
  // notch and rounded corners: the gutter grows to the safe-area inset there, and stays the usual
  // 1.25rem or 2rem everywhere else (the insets are 0).
  gutter: {
    default: "max(1.25rem, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))",
    [breakpoints.md]: "max(2rem, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))",
  },
  pageWidth: "88rem",
})
