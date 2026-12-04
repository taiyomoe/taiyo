import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Spinner } from "@taiyomoe/ui/components/ui/spinner"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"

const sheenSweep = stylex.keyframes({
  "0%": { transform: "translateX(-130%) skewX(-18deg)" },
  "26%, 100%": { transform: "translateX(330%) skewX(-18deg)" },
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
    animationDuration: "5s",
    animationFillMode: "backwards",
    animationIterationCount: "infinite",
    animationName: sheenSweep,
    animationTimingFunction: "ease-in-out",
    backgroundImage: `linear-gradient(90deg, transparent, color-mix(in srgb, ${scene.paper} 55%, transparent), transparent)`,
    pointerEvents: "none",
    position: "absolute",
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
