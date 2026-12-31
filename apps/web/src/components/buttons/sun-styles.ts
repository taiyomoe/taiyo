import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, consts, font, motion, radius, text } from "@taiyomoe/ui/styles/tokens.stylex"

export const sunStyles = stylex.create({
  base: {
    borderRadius: radius.full,
    borderStyle: "none",
    overflow: "hidden",
    backgroundImage: `linear-gradient(95deg, ${scene.brand} 0%, ${scene.flare} 50%, ${scene.gold} 100%)`,
    // The glow grows under a mouse only: a tap would leave it lit until the next tap elsewhere.
    boxShadow: {
      default: `0 6px 18px color-mix(in srgb, ${scene.brand} 32%, transparent)`,
      [consts.hover]: {
        default: `0 6px 18px color-mix(in srgb, ${scene.brand} 32%, transparent)`,
        ":hover:not(:disabled)": `0 10px 30px color-mix(in srgb, ${scene.brand} 50%, transparent)`,
      },
    },
    color: scene.ink,
    cursor: { default: "pointer", ":disabled": "not-allowed" },
    fontFamily: font.sans,
    fontWeight: 800,
    lineHeight: 1.2,
    opacity: { default: 1, ":disabled": 0.7 },
    position: "relative",
    textAlign: "center",
    // A label wider than a narrow screen wraps onto a second line instead of pushing the
    // button, and everything centred around it, past the edges.
    textWrap: "balance",
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: `${motion.press}, ${motion.hover}`,
    transitionProperty: "transform, box-shadow",
    transitionTimingFunction: `${motion.easeOut}, ease`,
    // A long press on the label selects it on iOS instead of pressing the button.
    userSelect: "none",
    maxWidth: "100%",
  },
  md: {
    paddingBlock: "0.5rem",
    paddingInline: "1.5rem",
    fontSize: text.base,
    minHeight: "3rem",
  },
  lg: {
    paddingBlock: "0.625rem",
    paddingInline: { default: "1.25rem", [breakpoints.sm]: "2.125rem" },
    fontSize: { default: text.base, [breakpoints.sm]: text.lg },
    minHeight: "3.625rem",
  },
  block: {
    width: "100%",
  },
  // A leading icon only fits beside a long label from the width of a common phone up. Below
  // that it goes, so the label keeps one line, or two balanced ones, centred in the button.
  icon: {
    display: { default: "none", [breakpoints.xs]: "block" },
    flexShrink: 0,
  },
})
