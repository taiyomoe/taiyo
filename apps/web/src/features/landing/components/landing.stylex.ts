import * as stylex from "@stylexjs/stylex"

export const landingQueries = stylex.defineConsts({
  // Hover motion, only on a device that can really hover and for a user who has not asked for
  // less motion: a tap fires a hover that sticks, and reduced motion drops the movement.
  hoverMotion:
    "@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
})
