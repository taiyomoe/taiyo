import type { CosmeticRarity } from "@taiyomoe/db/cosmetics"
import { rarity } from "@/features/shop/lib/rarity.stylex"

export const RARITY_COLORS: Record<CosmeticRarity, { main: string; light: string; deep: string }> =
  {
    common: { main: rarity.commonMain, light: rarity.commonLight, deep: rarity.commonDeep },
    rare: { main: rarity.rareMain, light: rarity.rareLight, deep: rarity.rareDeep },
    epic: { main: rarity.epicMain, light: rarity.epicLight, deep: rarity.epicDeep },
    legendary: {
      main: rarity.legendaryMain,
      light: rarity.legendaryLight,
      deep: rarity.legendaryDeep,
    },
  }
