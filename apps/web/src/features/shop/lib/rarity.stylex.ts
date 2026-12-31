import * as stylex from "@stylexjs/stylex"

/** Each cosmetic rarity's hue: the main swatch, its light and deep ends, and the shade its label text is mixed from. */
export const rarity = stylex.defineConsts({
  commonMain: "#a1a1aa",
  commonLight: "#f4f4f5",
  commonDeep: "#52525b",
  rareMain: "#0ea5e9",
  rareLight: "#bae6fd",
  rareDeep: "#075985",
  rareText: "#0284c7",
  epicMain: "#a855f7",
  epicLight: "#e9d5ff",
  epicDeep: "#581c87",
  epicText: "#9333ea",
  legendaryMain: "#f59e0b",
  legendaryLight: "#fef3c7",
  legendaryDeep: "#92400e",
  legendaryText: "#d97706",
})
