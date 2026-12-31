import type { Sx } from "@taiyomoe/ui/styles/sx"
import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { colors, consts, media, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"

const styles = stylex.create({
  button: {
    borderColor: media.border,
    borderRadius: radius.full,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.5rem",
    paddingInline: "0.875rem",
    alignItems: "center",
    backdropFilter: "blur(12px)",
    // A tap fires a hover that sticks once the finger lifts, so only a real pointer lights it.
    backgroundColor: {
      default: media.glass,
      ":disabled": `color-mix(in srgb, ${media.glass} 65%, transparent)`,
      [consts.hover]: { default: null, ":hover:not(:disabled)": media.glassHover },
    },
    boxShadow: `inset 0 1px color-mix(in srgb, ${colors.highlight} 8%, transparent), 0 8px 24px -8px color-mix(in srgb, ${colors.shadow} 60%, transparent)`,
    color: { default: media.foreground, ":disabled": media.subtleForeground },
    cursor: { default: "pointer", ":disabled": "default" },
    display: "inline-flex",
    flexShrink: 0,
    fontSize: "0.875rem",
    fontWeight: 500,
    justifyContent: "center",
    outlineColor: media.foreground,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    transform: { default: null, ":active:not(:disabled)": "scale(0.97)" },
    transitionDuration: `${motion.hover}, ${motion.hover}, ${motion.press}`,
    transitionProperty: "background-color, color, transform",
    transitionTimingFunction: motion.easeOut,
    height: "2.5rem",
  },
  icon: {
    paddingInline: 0,
    width: "2.5rem",
  },
  large: {
    height: "3rem",
    width: "3rem",
  },
})

export function OverlayButton({
  label,
  children,
  iconOnly = false,
  large = false,
  disabled = false,
  onClick,
  sx,
}: {
  label: string
  children: ReactNode
  iconOnly?: boolean
  large?: boolean
  disabled?: boolean
  onClick: () => void
  sx?: Sx
}) {
  return (
    <button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      sx={[styles.button, iconOnly && styles.icon, large && styles.large, sx]}
      title={iconOnly ? label : undefined}
      type="button"
    >
      {children}
    </button>
  )
}
