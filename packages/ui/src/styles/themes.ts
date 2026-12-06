import * as stylex from "@stylexjs/stylex"
import { palette, surface } from "./palette.stylex"
import { scene } from "./scene.stylex"
import { colors, font, radius, shadows } from "./tokens.stylex"

/**
 * Themes live outside `*.stylex.ts` files: those may only export variable and constant
 * definitions.
 *
 * Do NOT reach for `createTheme` to re-point a single token for a subtree: the class it emits
 * redeclares the whole group, so every value you did not override is reset to its default — the
 * light theme — under that element.
 */

/** Every token of a group: a token added to `colors` fails the type check until dark has it too. */
type Complete<T extends { __tokens: object }> = { readonly [Key in keyof T["__tokens"]]: string }

const darkColors: Complete<typeof colors> = {
  background: surface.darkBackground,
  foreground: palette.neutral100,
  card: surface.darkCard,
  cardForeground: palette.neutral100,
  popover: surface.darkPopover,
  popoverForeground: palette.neutral100,
  primary: palette.brand,
  primaryForeground: palette.white,
  secondary: `rgb(255 255 255 / 6%)`,
  secondaryForeground: palette.neutral100,
  muted: `rgb(255 255 255 / 5%)`,
  mutedForeground: palette.neutral450,
  accent: `rgb(255 255 255 / 6%)`,
  accentForeground: palette.neutral100,
  well: surface.darkWell,
  chip: surface.darkField,
  chipHover: surface.darkChipHover,
  wellRaised: `rgb(255 255 255 / 10%)`,
  field: surface.darkField,
  keycap: surface.darkKeycap,
  keycapBorder: surface.darkKeycapBorder,
  border: `rgb(255 255 255 / 8%)`,
  input: `rgb(255 255 255 / 9%)`,
  ring: palette.brand,
  destructive: `color-mix(in srgb, ${palette.red500} 90%, ${palette.white})`,
  destructiveForeground: palette.red400,
  onDestructive: palette.white,
  info: palette.blue500,
  infoForeground: palette.blue400,
  success: palette.emerald500,
  successForeground: palette.emerald400,
  warning: palette.amber500,
  warningForeground: palette.amber400,
  chart1: palette.brand,
  chart2: palette.emerald400,
  chart3: palette.violet400,
  chart4: palette.pink500,
  chart5: palette.amber400,
  contentSuggestive: palette.peach400,
  contentNsfw: palette.pink400,
  contentNsfl: palette.crimson400,
  contentNsfwShine: palette.white,
  sidebar: surface.darkSidebar,
  sidebarForeground: `color-mix(in srgb, ${palette.neutral100} 70%, ${surface.darkSidebar})`,
  sidebarAccent: `rgb(255 255 255 / 6%)`,
  sidebarAccentForeground: palette.neutral100,
  sidebarBorder: `rgb(255 255 255 / 6%)`,
  sidebarRing: palette.brand,
  skeleton: `rgb(255 255 255 / 8%)`,
  skeletonHighlight: `rgb(255 255 255 / 7%)`,
  thumb: palette.white,
  sparkle: palette.amber400,
  backdrop: `rgb(0 0 0 / 32%)`,
  shadow: palette.black,
  highlight: palette.white,
}
const darkTheme = stylex.createTheme(colors, darkColors)
/** Only the elevation shadows change; the other shadows are the same in both themes. */
const darkShadows = stylex.createTheme(shadows, {
  raised: "0 1px 2px rgb(0 0 0 / 32%), 0 16px 40px -16px rgb(0 0 0 / 48%)",
  overlay: "0 4px 12px rgb(0 0 0 / 40%), 0 32px 64px -16px rgb(0 0 0 / 56%)",
  sunken: "inset 0 1px 2px rgb(0 0 0 / 48%), inset 0 0 0 1px rgb(255 255 255 / 2%)",
  edge: "0 -1px rgb(255 255 255 / 8%)",
  thumb: "0 1px 2px rgb(0 0 0 / 40%)",
})
/**
 * The plain CSS custom properties that the stylesheets (`structural.css`, `reset.css`, the apps'
 * own) read, pointed at the tokens. A custom property holding `var()` is resolved where it is
 * declared, so it has to be declared again on every element that carries a theme.
 */
const cssVars = stylex.create({
  root: {
    "--taiyo-background": colors.background,
    "--taiyo-border": colors.border,
    "--taiyo-card": colors.card,
    "--taiyo-destructive": colors.destructive,
    "--taiyo-font-mono": font.mono,
    "--taiyo-font-sans": font.sans,
    "--taiyo-foreground": colors.foreground,
    "--taiyo-info": colors.info,
    "--taiyo-muted-foreground": colors.mutedForeground,
    "--taiyo-primary": colors.primary,
    "--taiyo-primary-foreground": colors.primaryForeground,
    "--taiyo-radius-xl": radius.xl,
    "--taiyo-radius-xxl": radius.xxl,
    "--taiyo-ring": colors.ring,
    "--taiyo-scene-night": scene.night,
    "--taiyo-scene-night-deep": scene.nightDeep,
    "--taiyo-sidebar-accent-foreground": colors.sidebarAccentForeground,
    "--taiyo-success": colors.success,
    "--taiyo-warning": colors.warning,
  },
})

/**
 * The app background of each theme as plain hex, for the `theme-color` meta that tints the browser
 * chrome (Android's status bar, an installed app's title bar), which doesn't read oklch or
 * `color-mix` everywhere. `surface.lightBackground` is oklch(94.2% 0 0) and
 * `surface.darkBackground` neutral 950 mixed with 1% white, converted to sRGB: keep them in step.
 */
export const themeChrome = {
  light: "#ececec",
  dark: "#0c0c0c",
} as const

/**
 * Everything an element needs to carry a theme, for `stylex.props()`. The apps and Storybook put
 * it on `<html>`, so components rendered into portals inherit it too; a subtree that is dark in
 * both themes puts `themeRoot(true)` on its own root.
 */
export function themeRoot(dark: boolean) {
  return [dark && darkTheme, dark && darkShadows, cssVars.root] as const
}
