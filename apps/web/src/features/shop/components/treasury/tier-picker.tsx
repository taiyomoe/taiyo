import type { LootBoxKey } from "@taiyomoe/db/loot-boxes"
import * as stylex from "@stylexjs/stylex"
import { colors, consts, font, media, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import type { ShopLootBox } from "@/features/shop/api/shop"
import { TIER_LABELS } from "@/features/shop/lib/tier-labels"
import { CHEST_PALETTES } from "@/features/shop/scene/chest-palettes"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const styles = stylex.create({
  group: {
    padding: "0.3125rem",
    borderColor: media.border,
    borderRadius: radius.full,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.25rem",
    backdropFilter: "blur(14px)",
    backgroundColor: media.glass,
    display: "inline-flex",
    maxWidth: "100%",
    overflowX: "auto",
    overscrollBehaviorX: "contain",
  },
  tier: {
    borderRadius: radius.full,
    borderStyle: "none",
    gap: "0.625rem",
    paddingBlock: "0.5rem",
    alignItems: "center",
    // A tap fires a hover that sticks until the next tap, so the hover tint only applies to a
    // device that can really hover.
    backgroundColor: {
      default: "transparent",
      [consts.hover]: { default: "transparent", ":hover": media.fill },
    },
    color: {
      default: media.mutedForeground,
      [consts.hover]: { default: media.mutedForeground, ":hover": media.foreground },
    },
    cursor: "pointer",
    display: "flex",
    flexShrink: 0,
    fontFamily: "inherit",
    fontSize: "0.875rem",
    fontWeight: 600,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    paddingInlineEnd: "1rem",
    paddingInlineStart: "0.875rem",
    touchAction: "manipulation",
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: `${motion.hover}, ${motion.hover}, ${motion.hover}, ${motion.press}`,
    transitionProperty: "background-color, color, box-shadow, transform",
    transitionTimingFunction: `ease, ease, ease, ${motion.easeOut}`,
    userSelect: "none",
  },
  selected: {
    backgroundColor: {
      default: media.fill,
      [consts.hover]: { default: media.fill, ":hover": media.fillHover },
    },
    boxShadow: `inset 0 1px 0 color-mix(in srgb, ${colors.highlight} 10%, transparent), 0 6px 18px -8px color-mix(in srgb, ${colors.shadow} 80%, transparent)`,
    color: { default: colors.highlight, ":hover": colors.highlight },
  },
  gem: (color: string) => ({
    borderRadius: 2,
    backgroundColor: color,
    boxShadow: `0 0 10px ${color}`,
    flexShrink: 0,
    transform: "rotate(45deg)",
    height: "0.5rem",
    width: "0.5rem",
  }),
  price: {
    color: media.subtleForeground,
    fontFamily: font.mono,
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
  },
})

export function TierPicker({
  boxes,
  selected,
  onSelect,
}: {
  boxes: readonly ShopLootBox[]
  selected: LootBoxKey
  onSelect: (box: LootBoxKey) => void
}) {
  return (
    <div aria-label={m.shop_treasury_pick()} role="radiogroup" sx={styles.group}>
      {boxes.map((box) => (
        <button
          key={box.key}
          aria-checked={box.key === selected}
          onClick={() => {
            onSelect(box.key)
          }}
          role="radio"
          sx={[styles.tier, box.key === selected && styles.selected]}
          type="button"
        >
          <span aria-hidden sx={styles.gem(CHEST_PALETTES[box.key].glow)} />
          {TIER_LABELS[box.key].name()}
          <span sx={styles.price}>{box.price.toLocaleString(getLocale())}</span>
        </button>
      ))}
    </div>
  )
}
