import type { RefObject } from "react"
import * as stylex from "@stylexjs/stylex"
import { Animated } from "@taiyomoe/ui/components/scene/animated"
import { PlasmaSun } from "@taiyomoe/ui/components/scene/plasma-sun"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"

const styles = stylex.create({
  root: {
    inset: 0,
    overflow: "hidden",
    pointerEvents: "none",
    position: "absolute",
  },
  aurora: {
    background: `radial-gradient(60% 80% at 50% 100%, color-mix(in srgb, ${scene.brand} 42%, transparent), transparent 70%)`,
    inset: "-20% -20% 30% -20%",
    filter: "blur(20px)",
    position: "absolute",
  },
  orbit: {
    aspectRatio: "1",
    position: "absolute",
    transform: "translateX(-50%)",
    left: "50%",
    top: "66%",
    width: "min(92%, 44rem)",
  },
  vignette: {
    background: `linear-gradient(180deg, ${scene.night} 0%, color-mix(in srgb, ${scene.night} 35%, transparent) 26%, color-mix(in srgb, ${scene.night} 50%, transparent) 50%, color-mix(in srgb, ${scene.night} 15%, transparent) 78%, color-mix(in srgb, ${scene.night} 35%, transparent) 100%)`,
    inset: 0,
    position: "absolute",
  },
})

export const AuthSun = ({ surfaceRef }: { surfaceRef: RefObject<HTMLElement | null> }) => (
  <div sx={styles.root}>
    <Animated sx={styles.aurora} animation="scene-aurora 14s ease-in-out infinite" />
    <PlasmaSun surfaceRef={surfaceRef} orbit={styles.orbit} />
    <div sx={styles.vignette} />
  </div>
)
