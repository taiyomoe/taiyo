import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { font, motion, radius, text } from "@taiyomoe/ui/styles/tokens.stylex"
import { Stars } from "@/components/scene/stars"
import { initialOf } from "@/lib/initials"

const styles = stylex.create({
  // Every citation sits in the same grid cell, so the block is as tall as the longest one and
  // the dots below never move when the next one comes in. The outgoing one fades out faster than
  // the incoming one fades in, and is hidden once gone so it cannot be read or selected.
  slide: {
    gridColumn: "1",
    gridRow: "1",
    opacity: 0,
    textShadow: `0 2px 18px color-mix(in srgb, ${scene.nightDeep} 70%, transparent)`,
    transitionDelay: `0s, ${motion.exitLarge}`,
    transitionDuration: `${motion.exitLarge}, 0s`,
    transitionProperty: "opacity, visibility",
    transitionTimingFunction: motion.easeOut,
    visibility: "hidden",
  },
  active: {
    opacity: 1,
    transitionDelay: "0s",
    transitionDuration: motion.enterLarge,
    visibility: "visible",
  },
  quote: {
    color: scene.paper,
    fontFamily: font.heading,
    fontSize: "clamp(24px, 2.4vw, 34px)",
    fontStyle: "italic",
    fontWeight: 700,
    lineHeight: 1.22,
    textWrap: "balance",
    marginBottom: "1.375rem",
    marginTop: "1rem",
  },
  author: {
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
  },
  avatar: {
    borderRadius: radius.full,
    alignItems: "center",
    backgroundImage: `linear-gradient(140deg, ${scene.brand}, ${scene.gold})`,
    color: scene.ink,
    display: "inline-flex",
    flexShrink: 0,
    fontFamily: font.heading,
    fontSize: text.lg,
    fontWeight: 700,
    justifyContent: "center",
    height: "2.625rem",
    width: "2.625rem",
  },
  identity: {
    lineHeight: 1.25,
  },
  who: {
    fontWeight: 700,
  },
  role: {
    color: `color-mix(in srgb, ${scene.paper} 55%, transparent)`,
    fontSize: "13px",
  },
})

export const AuthCitation = ({
  active,
  rating,
  quote,
  who,
  role,
}: {
  active: boolean
  rating: number
  quote: string
  who: string
  role: string
}) => (
  <div aria-hidden={!active} sx={[styles.slide, active && styles.active]}>
    <Stars filled={rating} />
    <p sx={styles.quote}>{`“${quote}”`}</p>
    <div sx={styles.author}>
      <span sx={styles.avatar}>{initialOf(who)}</span>
      <div sx={styles.identity}>
        <div sx={styles.who}>{who}</div>
        <div sx={styles.role}>{role}</div>
      </div>
    </div>
  </div>
)
