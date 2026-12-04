import * as stylex from "@stylexjs/stylex"
import { scene } from "./scene.stylex"
import { colors } from "./tokens.stylex"

export const cssVars = stylex.defineVars({
  "--background": colors.background,
  "--foreground": colors.foreground,
  "--card": colors.card,
  "--muted-foreground": colors.mutedForeground,
  "--border": colors.border,
  "--primary": colors.primary,
  "--primary-foreground": colors.primaryForeground,
  "--ring": colors.ring,
  "--destructive": colors.destructive,
  "--info": colors.info,
  "--success": colors.success,
  "--warning": colors.warning,
  "--sidebar-accent-foreground": colors.sidebarAccentForeground,
  "--scene-night": scene.night,
  "--scene-night-deep": scene.nightDeep,
})
