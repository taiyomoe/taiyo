import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Spinner } from "@taiyomoe/ui/components/ui/spinner"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"

// An attention loop on the call to action, not a constant shimmer: the first sweep waits until the
// visitor has had a moment with the page, then each 1.3s sweep is followed by a long rest, so it
// catches the eye now and then instead of pulling at it while they read or fill in a form.
const sheenSweep = stylex.keyframes({
  "0%": { transform: "translateX(-130%) skewX(-18deg)" },
  "16%, 100%": { transform: "translateX(330%) skewX(-18deg)" },
})
const styles = stylex.create({
  label: {
    gap: "0.5rem",
    alignItems: "center",
    display: "inline-flex",
    justifyContent: "center",
    position: "relative",
    zIndex: 2,
  },
  labelLoading: {
    opacity: 0,
  },
  loader: {
    inset: 0,
    alignItems: "center",
    display: "inline-flex",
    justifyContent: "center",
    position: "absolute",
    zIndex: 2,
  },
  sheen: {
    animationDelay: "2.5s",
    animationDuration: "8s",
    animationFillMode: "both",
    animationIterationCount: "infinite",
    // Decoration only, so reduced motion drops it, and the strip rests outside the button.
    animationName: { default: sheenSweep, [consts.reducedMotion]: "none" },
    animationTimingFunction: motion.easeInOut,
    backgroundImage: `linear-gradient(90deg, transparent, color-mix(in srgb, ${scene.paper} 55%, transparent), transparent)`,
    pointerEvents: "none",
    position: "absolute",
    transform: "translateX(-130%) skewX(-18deg)",
    zIndex: 1,
    bottom: 0,
    left: 0,
    top: 0,
    width: "33.3333%",
  },
})

export const SunBody = ({ children, loading }: { children: ReactNode; loading?: boolean }) => (
  <>
    <span sx={[styles.label, loading === true && styles.labelLoading]}>{children}</span>
    {loading === true ? (
      <span sx={styles.loader}>
        <Spinner />
      </span>
    ) : null}
    <span aria-hidden sx={styles.sheen} />
  </>
)
