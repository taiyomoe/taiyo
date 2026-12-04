import * as stylex from "@stylexjs/stylex"

/** Scanners need dark modules on a light ground, whatever the theme. */
export const qrColors = stylex.defineConsts({
  ink: "#000000",
  paper: "#ffffff",
})
