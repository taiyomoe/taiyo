import { ArrowDown01Icon, Sun03Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import * as stylex from "@stylexjs/stylex"
import { Embers } from "@taiyomoe/ui/components/scene/embers"
import { LandingSun } from "@taiyomoe/ui/components/scene/landing-sun"
import { scene, sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { font } from "@taiyomoe/ui/styles/tokens.stylex"
import { useRef } from "react"
import { SunLink } from "@/components/buttons/sun-link"
import { sunStyles } from "@/components/buttons/sun-styles"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  hero: {
    overflow: "hidden",
    paddingInline: "1.5rem",
    alignItems: "center",
    backgroundColor: scene.night,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    position: "relative",
    textAlign: "center",
    touchAction: "pan-y pinch-zoom",
    minHeight: "100vh",
    paddingBottom: "clamp(10rem, 28vh, 20rem)",
    paddingTop: "7.5rem",
  },
  content: {
    gap: "1.625rem",
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    zIndex: 3,
    maxWidth: "55rem",
  },
  scrim: {
    backgroundImage: `radial-gradient(60% 56% at 50% 46%, color-mix(in srgb, ${scene.nightDeep} 62%, transparent), color-mix(in srgb, ${scene.nightDeep} 28%, transparent) 60%, transparent 78%)`,
    filter: "blur(8px)",
    pointerEvents: "none",
    position: "absolute",
    transform: "translate(-50%, -50%)",
    zIndex: 1,
    height: "32.5rem",
    left: "50%",
    top: "42%",
    width: "min(51.25rem, 92vw)",
  },
  title: {
    margin: 0,
    color: scene.paper,
    fontFamily: sceneFont.display,
    fontSize: "clamp(2.875rem, 7vw, 5.75rem)",
    fontWeight: font.weightBold,
    letterSpacing: "-0.03em",
    lineHeight: 0.98,
    textShadow: `0 4px 40px color-mix(in srgb, ${scene.nightDeep} 60%, transparent)`,
    textWrap: "balance",
  },
  subtitle: {
    margin: 0,
    color: `color-mix(in srgb, ${scene.paper} 74%, transparent)`,
    fontSize: "clamp(1.0625rem, 1.7vw, 1.3125rem)",
    lineHeight: 1.5,
    textWrap: "pretty",
    maxWidth: "35rem",
  },
  actions: {
    gap: "0.875rem",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: "0.375rem",
  },
  // A 46px square around the arrow: wide enough to hit, without turning the whole bottom
  // strip of the hero into an invisible link.
  scrollCue: {
    padding: "0.75rem",
    color: `color-mix(in srgb, ${scene.paper} 40%, transparent)`,
    display: "flex",
    position: "absolute",
    transform: "translateX(-50%)",
    zIndex: 4,
    bottom: "0.625rem",
    left: "50%",
  },
})

export const LandingHero = () => {
  const heroRef = useRef<HTMLElement>(null)

  return (
    <section ref={heroRef} sx={styles.hero}>
      <LandingSun surfaceRef={heroRef} />
      <Embers count={30} />
      <div sx={styles.scrim} />

      <div sx={styles.content}>
        <h1 sx={styles.title}>{m.landing_hero_title()}</h1>
        <p sx={styles.subtitle}>{m.landing_hero_subtitle()}</p>
        <div sx={styles.actions}>
          <SunLink to="/auth/sign-up">
            <HugeiconsIcon icon={Sun03Icon} size={20} {...stylex.props(sunStyles.icon)} />
            {m.landing_hero_cta_primary()}
          </SunLink>
        </div>
      </div>

      <a href="#reasons" aria-label={m.landing_hero_scroll_hint()} sx={styles.scrollCue}>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={22}
          style={{ animation: "scene-bob 2.4s ease-in-out infinite" }}
        />
      </a>
    </section>
  )
}
