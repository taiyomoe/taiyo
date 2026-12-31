import * as stylex from "@stylexjs/stylex"
import { switchMarker } from "./markers.stylex"
import { breakpoints, colors, consts, motion, radius, shadows } from "./tokens.stylex"

export const surface = stylex.create({
  raisedEdge: {
    "::before": {
      inset: 0,
      borderRadius: "inherit",
      boxShadow: shadows.edge,
      content: '""',
      pointerEvents: "none",
      position: "absolute",
    },
  },
})

export const tap = stylex.create({
  target: {
    "::after": {
      content: {
        default: "none",
        [consts.pointerCoarse]: '""',
      },
      position: "absolute",
      height: "100%",
      minHeight: "2.75rem",
      minWidth: "2.75rem",
      width: "100%",
    },
  },
})

export const focus = stylex.create({
  control: {
    outlineColor: colors.ring,
    outlineOffset: 1,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
  },
})

export const field = stylex.create({
  /**
   * The focus ring of a text field: the border takes the ring colour and a soft outline grows
   * around it while anything inside the field has focus.
   */
  focus: {
    borderColor: {
      default: colors.input,
      ":focus-within": colors.ring,
    },
    outlineColor: `color-mix(in srgb, ${colors.ring} 24%, transparent)`,
    outlineStyle: {
      default: "none",
      ":focus-within": "solid",
    },
    outlineWidth: 3,
  },
  /** Tints the border and the focus ring destructive. Pass it after the field's own styles. */
  invalid: {
    borderColor: {
      default: `color-mix(in srgb, ${colors.destructive} 36%, transparent)`,
      ":focus-within": `color-mix(in srgb, ${colors.destructive} 64%, transparent)`,
    },
    outlineColor: `color-mix(in srgb, ${colors.destructive} 16%, transparent)`,
  },
})

export const backdrop = stylex.create({
  /** The dimmed, blurred layer behind a modal surface. */
  base: {
    inset: 0,
    backdropFilter: "blur(8px)",
    backgroundColor: colors.backdrop,
    position: "fixed",
    zIndex: 50,
  },
  /** Fades the backdrop with the dialog or sheet above it. */
  fade: {
    opacity: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: 1,
    },
    transitionDuration: {
      "[data-ending-style]": motion.exitLarge,
      default: motion.enterLarge,
    },
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeOut,
  },
})

/**
 * A switch's thumb follows the checked and pressed state of the element that spreads
 * `switchMarker`: the switch itself, or the menu or drawer item a switch is drawn in.
 */
export const switches = stylex.create({
  thumb: {
    borderRadius: {
      default: "var(--thumb-size)",
      [stylex.when.ancestor(":active", switchMarker)]:
        "var(--thumb-size) / calc(var(--thumb-size) * 1.1)",
    },
    aspectRatio: "1",
    backgroundColor: colors.thumb,
    boxShadow: shadows.thumb,
    display: "block",
    pointerEvents: "none",
    scale: {
      default: null,
      [stylex.when.ancestor(":active", switchMarker)]: "1.1 1",
    },
    transformOrigin: {
      default: "left",
      [stylex.when.ancestor("[data-checked]", switchMarker)]: "var(--thumb-size) 50%",
    },
    transitionDelay: "0s, 0s, 0.1s, 0s",
    transitionDuration: "0.15s, 0.15s, 0.1s, 0.15s",
    transitionProperty: "translate, border-radius, scale, transform-origin",
    // The thumb travels across the track and stays on screen, so it eases in and out rather than
    // decelerating like something that enters.
    transitionTimingFunction: motion.easeInOut,
    translate: {
      default: null,
      [stylex.when.ancestor("[data-checked]", switchMarker)]: "calc(var(--thumb-size) - 4px)",
    },
    willChange: "transform",
    height: "100%",
  },
  /** The smaller track a menu or drawer item draws its switch in. */
  compactTrack: {
    "--thumb-size": {
      default: "1rem",
      [breakpoints.sm]: "0.75rem",
    },
    padding: "1px",
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: {
      "[data-checked]": colors.primary,
      "[data-unchecked]": colors.well,
      default: null,
    },
    boxShadow: {
      "[data-unchecked]": `${shadows.track}, ${shadows.sunken}`,
      default: shadows.track,
    },
    display: "inline-flex",
    flexShrink: 0,
    opacity: {
      "[data-disabled]": 0.64,
      default: null,
    },
    transitionDuration: "200ms",
    transitionProperty: "background-color, box-shadow",
    height: "calc(var(--thumb-size) + 2px)",
    width: "calc(var(--thumb-size) * 2 - 2px)",
  },
})

export const a11y = stylex.create({
  srOnly: {
    margin: -1,
    padding: 0,
    borderWidth: 0,
    overflow: "hidden",
    clipPath: "inset(50%)",
    position: "absolute",
    whiteSpace: "nowrap",
    height: "1px",
    width: "1px",
  },
})

/**
 * Content that stays on screen while its replacement loads (a list's previous page kept as
 * placeholder data, a board while the next one is fetched). Put `base` on the container and add
 * `dimmed` while the data is stale: it dims only after a beat, so an answer the cache gives at
 * once never flickers, and brightens without the delay the moment the new data lands. The content
 * keeps its size the whole time, unlike a swap to a spinner or a skeleton.
 */
export const stale = stylex.create({
  base: {
    opacity: 1,
    transitionDuration: motion.hover,
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeOut,
  },
  dimmed: {
    opacity: 0.6,
    transitionDelay: "150ms",
  },
})

export const transitions = stylex.create({
  /**
   * An anchored popup grows out of its trigger: a fade plus a scale from 96% around the
   * `--transform-origin` Base UI computes from the trigger's side. Reduced motion keeps the fade
   * and drops the scale. `data-instant` is set when the popup opens from the keyboard, closes on
   * Escape, or follows another popup in the same group (a tooltip after a tooltip, a menubar
   * menu after its neighbour); those switch with no animation, since anything repeated that often
   * reads as lag.
   */
  popup: {
    opacity: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: null,
    },
    scale: {
      "[data-ending-style]": { default: "0.96", [consts.reducedMotion]: "1" },
      "[data-starting-style]": { default: "0.96", [consts.reducedMotion]: "1" },
      default: null,
    },
    transformOrigin: "var(--transform-origin)",
    transitionDuration: {
      "[data-ending-style]": motion.exit,
      // Listed last so it wins over the ending style when both apply.
      "[data-instant]": "0s",
      default: motion.enter,
    },
    transitionProperty: "opacity, scale",
    transitionTimingFunction: motion.easeOut,
  },
  chevronFlip: {
    rotate: {
      default: "0deg",
      [stylex.when.ancestor("[data-popup-open]")]: "180deg",
    },
    transitionDuration: motion.enter,
    transitionProperty: "rotate",
    transitionTimingFunction: motion.easeOut,
  },
  chevronTurn: {
    opacity: {
      default: 0.8,
      [stylex.when.ancestor("[data-popup-open]")]: 1,
    },
    rotate: {
      default: "0deg",
      [stylex.when.ancestor("[data-popup-open]")]: "90deg",
    },
    transitionDuration: motion.enter,
    transitionProperty: "rotate, opacity",
    transitionTimingFunction: motion.easeOut,
  },
})
