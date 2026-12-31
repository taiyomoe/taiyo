import * as stylex from "@stylexjs/stylex"
import { Close } from "@taiyomoe/ui/components/icons"
import { scene, sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, consts, font, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { useEffect, useId, useState } from "react"
import {
  type SunPhase,
  SUNSET_MS,
  SunsetScene,
} from "@/features/home/components/closure-notice/sunset-scene"
import { sunset } from "@/features/home/components/closure-notice/sunset.stylex"
import { usePrefersReducedMotion } from "@/features/home/hooks/use-prefers-reduced-motion"
import { m } from "@/paraglide/messages"

const LEAVE_MS = 280
// Without WebGL the sun never reports a frame, and its flat stand-in goes down on its own.
const SUN_TIMEOUT_MS = 1500
const rise = stylex.keyframes({
  from: { opacity: 0, transform: "translateY(24px)" },
})
const reveal = stylex.keyframes({
  from: { opacity: 0, transform: "translateY(10px)" },
})
const styles = stylex.create({
  // The night scene in both themes, like the landing it borrows its sun from.
  card: {
    borderRadius: "1.625rem",
    overflow: "hidden",
    animationDuration: "800ms",
    animationName: { default: rise, [consts.reducedMotion]: "none" },
    animationTimingFunction: motion.easeOut,
    backgroundColor: scene.nightDeep,
    boxShadow: `0 0 0 1px color-mix(in srgb, ${scene.paper} 10%, transparent), ${sunset.cardShadow}`,
    color: scene.paper,
    position: "fixed",
    transitionDuration: `${LEAVE_MS}ms`,
    transitionProperty: "opacity, transform",
    transitionTimingFunction: "ease-in",
    // Under the upload tray and the impersonation bar, which share the bottom of the screen.
    zIndex: 35,
    // Clear of the home indicator and of a notch on a phone held sideways.
    bottom: "max(1rem, env(safe-area-inset-bottom, 0px))",
    right: {
      default: "max(0.75rem, env(safe-area-inset-right, 0px))",
      [breakpoints.sm]: "max(1rem, env(safe-area-inset-right, 0px))",
    },
    width: {
      default: "calc(100% - 2 * max(0.75rem, env(safe-area-inset-right, 0px)))",
      [breakpoints.sm]: "21.75rem",
    },
  },
  leaving: {
    opacity: 0,
    transform: { default: "translateY(10px)", [consts.reducedMotion]: "none" },
  },
  text: {
    paddingInline: "1.5rem",
    position: "relative",
    textAlign: "center",
    paddingBottom: "1.5rem",
    // The horizon, then a stretch of water left to the reflection.
    paddingTop: "13.125rem",
  },
  line: {
    animationDuration: "700ms",
    animationFillMode: "backwards",
    animationName: { default: reveal, [consts.reducedMotion]: "none" },
    animationTimingFunction: motion.easeOut,
  },
  title: {
    margin: 0,
    animationDelay: "260ms",
    fontFamily: sceneFont.display,
    fontSize: "1.5625rem",
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
    lineHeight: 1.12,
    textWrap: "balance",
  },
  body: {
    margin: 0,
    animationDelay: "340ms",
    color: `color-mix(in srgb, ${scene.paper} 74%, transparent)`,
    fontSize: "0.875rem",
    lineHeight: 1.5,
    textWrap: "balance",
    marginTop: "0.5rem",
  },
  dismiss: {
    padding: 0,
    borderRadius: "50%",
    borderWidth: 0,
    alignItems: "center",
    backgroundColor: {
      default: `color-mix(in srgb, ${scene.nightDeep} 42%, transparent)`,
      ":hover": {
        default: null,
        [consts.hover]: `color-mix(in srgb, ${scene.nightDeep} 72%, transparent)`,
      },
    },
    color: scene.paper,
    cursor: "pointer",
    display: "flex",
    justifyContent: "center",
    outlineColor: scene.goldLight,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    position: "absolute",
    transform: { default: null, ":active": "scale(0.94)" },
    transitionDuration: `${motion.hover}, ${motion.press}`,
    transitionProperty: "background-color, transform",
    transitionTimingFunction: "ease",
    height: "2.25rem",
    right: "0.625rem",
    top: "0.625rem",
    width: "2.25rem",
  },
})

export function ClosureCard({ onDismissed }: { onDismissed: () => void }) {
  const titleId = useId()
  const reducedMotion = usePrefersReducedMotion()
  const [phase, setPhase] = useState<SunPhase>(reducedMotion ? "low" : "high")
  const [leaving, setLeaving] = useState(false)
  const goDown = () => {
    setPhase((current) => (current === "high" ? "low" : current))
  }

  useEffect(() => {
    const timeout = setTimeout(() => {
      setPhase((current) => (current === "high" ? "low" : current))
    }, SUN_TIMEOUT_MS)

    return () => {
      clearTimeout(timeout)
    }
  }, [])

  // The sun sets, then the card leaves. The timers outlive the page on purpose: someone who
  // navigates away meanwhile did close the notice.
  const close = () => {
    const sunsetMs = reducedMotion ? 0 : SUNSET_MS

    if (phase === "set") {
      return
    }

    setPhase("set")
    setTimeout(() => {
      setLeaving(true)
    }, sunsetMs)
    setTimeout(onDismissed, sunsetMs + LEAVE_MS)
  }

  return (
    <aside aria-labelledby={titleId} sx={[styles.card, leaving && styles.leaving]}>
      <SunsetScene onSunDrawn={goDown} phase={phase} />
      <div sx={styles.text}>
        <h2 id={titleId} sx={[styles.line, styles.title]}>
          {m.closure_notice_title()}
        </h2>
        <p sx={[styles.line, styles.body]}>{m.closure_notice_body()}</p>
      </div>
      <button
        aria-label={m.closure_notice_dismiss()}
        onClick={close}
        sx={styles.dismiss}
        type="button"
      >
        <Close size={16} />
      </button>
    </aside>
  )
}
