import * as stylex from "@stylexjs/stylex"
import { Embers } from "@taiyomoe/ui/components/scene/embers"
import { PlasmaSun } from "@taiyomoe/ui/components/scene/plasma-sun"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { rand, round } from "@taiyomoe/ui/utils/scene/deterministic"
import { type CSSProperties, useRef } from "react"
import { sunset } from "@/features/home/components/closure-notice/sunset.stylex"
import { createWaterReflection } from "@/features/home/lib/water-reflection"

/** `high` in the sky, `low` on the horizon, or `set` behind it. */
export type SunPhase = "high" | "low" | "set"

/** How long the sun takes to go from the horizon to out of sight. */
export const SUNSET_MS = 820

const SUN_RADIUS = 58
const HORIZON = "9.875rem"
const twinkle = stylex.keyframes({
  from: { opacity: 0.95 },
  to: { opacity: 0.15, transform: "scale(0.6)" },
})
const flash = stylex.keyframes({
  "0%": { opacity: 0, transform: "scaleX(0)" },
  "35%": { opacity: 1, transform: "scaleX(0.35)" },
  "100%": { opacity: 0, transform: "scaleX(1)" },
})
const styles = stylex.create({
  sky: {
    insetInline: 0,
    overflow: "hidden",
    backgroundImage: `linear-gradient(${sunset.duskTop}, ${sunset.duskMiddle} 50%, ${sunset.duskLow} 90%, ${sunset.duskHorizon})`,
    position: "absolute",
    height: HORIZON,
    top: 0,
  },
  layer: {
    inset: 0,
    position: "absolute",
  },
  daylight: {
    backgroundImage: `linear-gradient(${sunset.dayTop}, ${sunset.dayMiddle} 48%, ${sunset.dayLow} 84%, ${sunset.dayHorizon})`,
  },
  star: {
    borderRadius: "50%",
    animationDirection: "alternate",
    animationIterationCount: "infinite",
    animationName: { default: twinkle, [consts.reducedMotion]: "none" },
    animationTimingFunction: "ease-in-out",
    backgroundColor: scene.paper,
    position: "absolute",
  },
  // Three radii around the sun's centre, as far as its beams reach. The mask rounds off the light
  // that a sun this small would otherwise throw up to the edges of its canvas.
  ride: {
    marginInlineStart: `${SUN_RADIUS * -3}px`,
    maskImage: "radial-gradient(closest-side, black 40%, transparent 92%)",
    position: "absolute",
    bottom: `${SUN_RADIUS * -3}px`,
    height: `${SUN_RADIUS * 6}px`,
    left: "50%",
    width: `${SUN_RADIUS * 6}px`,
  },
  orbit: {
    position: "absolute",
    height: `${SUN_RADIUS * 2}px`,
    left: `${SUN_RADIUS * 2}px`,
    top: `${SUN_RADIUS * 2}px`,
    width: `${SUN_RADIUS * 2}px`,
  },
  sea: {
    insetInline: 0,
    backgroundImage: `linear-gradient(${sunset.seaTop}, ${sunset.seaMiddle} 34%, ${scene.nightDeep} 70%)`,
    position: "absolute",
    bottom: 0,
    top: HORIZON,
  },
  water: {
    position: "absolute",
    height: "5.25rem",
    left: 0,
    top: HORIZON,
    width: "100%",
  },
  horizon: {
    insetInline: 0,
    backgroundImage: `linear-gradient(90deg, transparent, color-mix(in srgb, ${scene.goldLight} 50%, transparent), transparent)`,
    position: "absolute",
    height: "1px",
    top: HORIZON,
  },
  flash: {
    insetInline: 0,
    animationDelay: "380ms",
    animationDuration: "760ms",
    animationFillMode: "both",
    animationName: { default: flash, [consts.reducedMotion]: "none" },
    animationTimingFunction: motion.easeOut,
    backgroundImage: `radial-gradient(50% 100% at 50% 50%, ${sunset.flash}, ${scene.goldLight} 25%, transparent)`,
    opacity: 0,
    position: "absolute",
    height: "3px",
    top: `calc(${HORIZON} - 1px)`,
  },
  // The descent takes its time and settles on the horizon; every layer of light follows it.
  falling: {
    transitionDuration: { default: "5.2s", [consts.reducedMotion]: "0s" },
    transitionProperty: "transform, opacity",
    transitionTimingFunction: "cubic-bezier(0.3, 0.12, 0.18, 1)",
  },
  setting: {
    transitionDuration: { default: `${SUNSET_MS}ms`, [consts.reducedMotion]: "0s" },
    transitionTimingFunction: "cubic-bezier(0.5, 0, 0.85, 0.6)",
  },
})
const sunAt = stylex.create({
  high: { transform: "translateY(-92px)" },
  low: { transform: "translateY(-8px)" },
  set: { opacity: 0, transform: "translateY(96px)" },
})
const daylightAt = stylex.create({
  high: { opacity: 1 },
  low: { opacity: 0.53 },
  set: { opacity: 0 },
})
const starsAt = stylex.create({
  high: { opacity: 0 },
  low: { opacity: 0.4 },
  set: { opacity: 1 },
})
const waterAt = stylex.create({
  high: { opacity: 1 },
  low: { opacity: 1 },
  set: { opacity: 0 },
})
const stars = Array.from({ length: 22 }, (_, i): CSSProperties & { key: number } => ({
  key: i,
  left: `${round(rand(i + 1) * 100)}%`,
  top: `${round(rand(i + 60) * 62)}%`,
  width: `${round(1 + rand(i + 90) * 1.3)}px`,
  height: `${round(1 + rand(i + 90) * 1.3)}px`,
  animationDuration: `${round(1.6 + rand(i + 30) * 2.6)}s`,
  animationDelay: `${round(rand(i + 44) * -4)}s`,
}))

/** The landing's sun going down over the sea, filling its positioned parent. Decorative. */
export function SunsetScene({ phase, onSunDrawn }: { phase: SunPhase; onSunDrawn: () => void }) {
  const skyRef = useRef<HTMLDivElement>(null)
  const rideRef = useRef<HTMLDivElement>(null)
  const waterRef = useRef<HTMLCanvasElement>(null)
  const reflectRef = useRef<ReturnType<typeof createWaterReflection>>(null)
  const pace = [styles.falling, phase === "set" && styles.setting]
  const onFrame = (canvas: HTMLCanvasElement) => {
    if (skyRef.current === null || waterRef.current === null) {
      return
    }

    if (reflectRef.current === null) {
      reflectRef.current = createWaterReflection({ water: waterRef.current, sky: skyRef.current })
      onSunDrawn()
    }

    reflectRef.current(canvas)
  }

  return (
    <div aria-hidden>
      <div ref={skyRef} sx={styles.sky}>
        <div sx={[styles.layer, styles.daylight, pace, daylightAt[phase]]} />
        <div sx={[styles.layer, pace, starsAt[phase]]}>
          {stars.map(({ key, ...style }) => (
            <span key={key} style={style} sx={styles.star} />
          ))}
        </div>
        <div ref={rideRef} sx={[styles.ride, pace, sunAt[phase]]}>
          <PlasmaSun onFrame={onFrame} orbit={styles.orbit} surfaceRef={rideRef} />
        </div>
        <Embers count={9} />
      </div>
      <div sx={styles.sea} />
      <canvas ref={waterRef} sx={[styles.water, pace, waterAt[phase]]} />
      <div sx={styles.horizon} />
      {phase === "set" ? <div sx={styles.flash} /> : null}
    </div>
  )
}
