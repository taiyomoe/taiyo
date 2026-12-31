import * as stylex from "@stylexjs/stylex"
import { colors, consts } from "@taiyomoe/ui/styles/tokens.stylex"
import { rarity } from "@/features/shop/lib/rarity.stylex"

const shine = stylex.keyframes({
  "0%": { backgroundPosition: "200% 0" },
  "100%": { backgroundPosition: "-200% 0" },
})

export const RARITY_STYLES = stylex.create({
  common: {
    borderColor: `color-mix(in srgb, ${colors.foreground} 14%, transparent)`,
    backgroundColor: `color-mix(in srgb, ${colors.foreground} 6%, transparent)`,
    color: colors.mutedForeground,
  },
  rare: {
    borderColor: `color-mix(in srgb, ${rarity.rareMain} 38%, transparent)`,
    backgroundColor: `color-mix(in srgb, ${rarity.rareMain} 14%, transparent)`,
    color: `color-mix(in srgb, ${rarity.rareText} 70%, ${colors.foreground})`,
  },
  epic: {
    borderColor: `color-mix(in srgb, ${rarity.epicMain} 40%, transparent)`,
    backgroundColor: `color-mix(in srgb, ${rarity.epicMain} 14%, transparent)`,
    color: `color-mix(in srgb, ${rarity.epicText} 72%, ${colors.foreground})`,
  },
  legendary: {
    borderColor: `color-mix(in srgb, ${rarity.legendaryMain} 55%, transparent)`,
    animationDuration: "6s",
    animationIterationCount: "infinite",
    animationName: { default: shine, [consts.reducedMotion]: "none" },
    animationTimingFunction: "linear",
    backgroundColor: `color-mix(in srgb, ${rarity.legendaryMain} 16%, transparent)`,
    backgroundImage: `linear-gradient(110deg, transparent 35%, color-mix(in srgb, ${colors.highlight} 28%, transparent) 50%, transparent 65%)`,
    backgroundSize: "200% 100%",
    boxShadow: `0 0 12px -4px color-mix(in srgb, ${rarity.legendaryMain} 60%, transparent)`,
    color: `color-mix(in srgb, ${rarity.legendaryText} 72%, ${colors.foreground})`,
  },
})
