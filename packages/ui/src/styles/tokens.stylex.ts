import * as stylex from "@stylexjs/stylex"
import { palette, surface } from "./palette.stylex"

export const colors = stylex.defineVars({
  background: surface.lightBackground,
  foreground: palette.neutral900,
  card: surface.lightCard,
  cardForeground: palette.neutral900,
  popover: palette.white,
  popoverForeground: palette.neutral900,
  primary: palette.brand,
  primaryForeground: palette.white,
  secondary: `rgb(0 0 0 / 8%)`,
  secondaryForeground: palette.neutral900,
  muted: `rgb(0 0 0 / 6%)`,
  mutedForeground: surface.lightMutedForeground,
  accent: `rgb(0 0 0 / 8%)`,
  accentForeground: palette.neutral900,
  well: surface.lightWell,
  chip: palette.white,
  chipHover: `rgb(0 0 0 / 6%)`,
  wellRaised: palette.white,
  field: surface.lightField,
  keycap: palette.white,
  keycapBorder: surface.lightKeycapBorder,
  border: `rgb(0 0 0 / 9%)`,
  input: `rgb(0 0 0 / 12%)`,
  ring: palette.brand,
  destructive: palette.red500,
  destructiveForeground: palette.red700,
  onDestructive: palette.white,
  info: palette.blue500,
  infoForeground: palette.blue700,
  success: palette.emerald500,
  successForeground: palette.emerald700,
  warning: palette.amber500,
  warningForeground: palette.amber700,
  chart1: palette.brand,
  chart2: palette.emerald500,
  chart3: palette.violet500,
  chart4: palette.pink500,
  chart5: palette.amber500,
  contentSuggestive: palette.amber700,
  contentNsfw: palette.pink700,
  contentNsfl: palette.crimson700,
  contentNsfwShine: palette.violet500,
  sidebar: surface.lightSidebar,
  sidebarForeground: `color-mix(in srgb, ${palette.neutral900} 64%, ${surface.lightSidebar})`,
  sidebarAccent: `rgb(0 0 0 / 8%)`,
  sidebarAccentForeground: palette.neutral900,
  sidebarBorder: `rgb(0 0 0 / 6%)`,
  sidebarRing: palette.brand,
  skeleton: `rgb(0 0 0 / 6%)`,
  skeletonHighlight: `rgb(255 255 255 / 64%)`,
  thumb: palette.white,
  sparkle: palette.amber400,
  backdrop: `rgb(0 0 0 / 32%)`,
  shadow: palette.black,
  highlight: palette.white,
})

export const shadows = stylex.defineVars({
  raised: "0 1px 2px rgb(0 0 0 / 6%), 0 12px 32px -12px rgb(0 0 0 / 14%)",
  overlay: "0 4px 12px rgb(0 0 0 / 8%), 0 32px 64px -16px rgb(0 0 0 / 20%)",
  sunken: "inset 0 1px 2px rgb(0 0 0 / 10%), inset 0 0 0 1px rgb(0 0 0 / 3%)",
  edge: "0 1px rgb(0 0 0 / 5%)",
  chip: "0 1px 2px 0 rgb(0 0 0 / 5%)",
  emboss: "inset 0 1px rgb(255 255 255 / 16%)",
  pressed: "inset 0 1px rgb(0 0 0 / 8%)",
  thumb: "0 1px 2px rgb(0 0 0 / 18%), 0 0 0 1px rgb(0 0 0 / 5%)",
  track: "inset 0 1px rgb(0 0 0 / 4%)",
})

export const media = stylex.defineVars({
  background: palette.black,
  scrim: "rgb(0 0 0 / 56%)",
  scrimStrong: "rgb(0 0 0 / 72%)",
  glass: "rgb(12 12 14 / 62%)",
  glassHover: "rgb(48 48 52 / 82%)",
  foreground: "rgb(255 255 255 / 92%)",
  mutedForeground: "rgb(255 255 255 / 64%)",
  subtleForeground: "rgb(255 255 255 / 48%)",
  border: "rgb(255 255 255 / 10%)",
  fill: "rgb(255 255 255 / 8%)",
  fillHover: "rgb(255 255 255 / 14%)",
  track: "rgb(128 128 128 / 32%)",
  trackFill: "rgb(128 128 128 / 56%)",
})

export const radius = stylex.defineVars({
  sm: "0.525rem",
  md: "0.7rem",
  lg: "0.875rem",
  xl: "1.225rem",
  xxl: "1.575rem",
  xxxl: "1.925rem",
  xxxxl: "2.275rem",
  full: "9999px",
})

export const text = stylex.defineVars({
  base: "1rem",
  lg: "1.125rem",
  xl: "1.25rem",
  xxxl: "2.25rem",
})

export const breakpoints = stylex.defineConsts({
  // Past the narrowest phones (320px), from a 384px one up.
  xs: "@media (width >= 24rem)",
  sm: "@media (width >= 40rem)",
  md: "@media (width >= 48rem)",
  lg: "@media (width >= 64rem)",
  xl: "@media (width >= 80rem)",
  "2xl": "@media (width >= 96rem)",
  maxSm: "@media (width < 40rem)",
  maxMd: "@media (width < 48rem)",
  maxLg: "@media (width < 64rem)",
  maxXl: "@media (width < 80rem)",
  max2xl: "@media (width < 96rem)",
  // Where a text field may drop below 16px. iOS zooms into any field under 16px on focus, and a
  // tablet is wider than `sm`, so the denser size is kept for mouse and trackpad users.
  smFine: "@media (width >= 40rem) and (pointer: fine)",
})

export const containers = stylex.defineConsts({
  "3xs": "@container (width >= 16rem)",
  "2xs": "@container (width >= 18rem)",
  xs: "@container (width >= 20rem)",
  sm: "@container (width >= 24rem)",
  md: "@container (width >= 28rem)",
  lg: "@container (width >= 32rem)",
  xl: "@container (width >= 36rem)",
  "2xl": "@container (width >= 42rem)",
  "3xl": "@container (width >= 48rem)",
  "4xl": "@container (width >= 56rem)",
  "5xl": "@container (width >= 64rem)",
  "6xl": "@container (width >= 72rem)",
  "7xl": "@container (width >= 80rem)",
})

export const consts = stylex.defineConsts({
  pointerCoarse: "@media (pointer: coarse)",
  pointerFine: "@media (pointer: fine)",
  reducedMotion: "@media (prefers-reduced-motion: reduce)",
  // Hover styles that move or reveal something. A tap fires a hover that sticks until the next tap
  // elsewhere, so they only apply to a device that can really hover.
  hover: "@media (hover: hover) and (pointer: fine)",
})

export const motion = stylex.defineConsts({
  easeOut: "cubic-bezier(0.23, 1, 0.32, 1)",
  // For something that moves or morphs while it stays on screen (a thumb, an indicator).
  easeInOut: "cubic-bezier(0.77, 0, 0.175, 1)",
  // Press feedback (`scale(0.97)` on `:active`), and color or background changes on hover.
  press: "160ms",
  hover: "150ms",
  enter: "180ms",
  exit: "120ms",
  enterLarge: "240ms",
  exitLarge: "160ms",
  slide: "300ms",
  // The drawer follows the finger, so it settles on the iOS sheet curve instead of `easeOut`, and
  // its exit is scaled by how hard it was flung.
  drawerEnter: "450ms",
  drawerExit: "400ms",
  drawerEase: "cubic-bezier(0.32, 0.72, 0, 1)",
  spring:
    "linear(0, 0.045 4.2%, 0.153 8.3%, 0.291 12.5%, 0.434 16.7%, 0.569 20.8%, 0.688 25%, 0.787 29.2%, 0.866 33.3%, 0.925 37.5%, 0.968 41.7%, 0.996 45.8%, 1.014 50%, 1.024 54.2%, 1.028 58.3%, 1.028 62.5%, 1.026 66.7%, 1.022 70.8%, 1.018 75%, 1.014 79.2%, 1.01 83.3%, 1.007 87.5%, 1.005 91.7%, 1.003 95.8%, 1)",
  springDuration: "550ms",
})

// Each web font is followed by a local fallback whose metrics are adjusted to match it (see the
// `@font-face` rules in globals.css), so the text laid out before the font arrives takes the same
// space and the swap changes the letterforms, not the layout.
export const font = stylex.defineVars({
  heading: '"Inter Variable", "Inter Fallback", system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", "JetBrains Mono Fallback", monospace',
  sans: '"Inter Variable", "Inter Fallback", system-ui, sans-serif',
  weightBold: "700",
  weightNormal: "400",
})
