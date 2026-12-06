import * as stylex from "@stylexjs/stylex"
import { palette } from "./palette.stylex"

const night = "#120a07"
const nightDeep = "#0d0705"

export const scene = stylex.defineVars({
  night,
  nightDeep,
  nightRaised: "#1a0d08",
  paper: "#fffcf8",
  ink: "#2a1208",
  brand: palette.brand,
  ember: "#fb6e54",
  flare: "#ff8a3d",
  sunCore: "#ffd060",
  sunHalo: "#ff8c28",
  sunRim: "#c8301c",
  gold: "#ffb820",
  goldLight: "#ffc94d",
  goldPale: "#ffe3a0",
})

export const sceneChrome = stylex.defineConsts({
  themeColor: night,
})

export const sceneFont = stylex.defineVars({
  // "PT Serif Fallback" is Georgia resized to PT Serif's metrics (globals.css), so the display
  // headings keep their size and line breaks when the web font swaps in.
  display: '"PT Serif", "PT Serif Fallback", Georgia, "Times New Roman", serif',
})
