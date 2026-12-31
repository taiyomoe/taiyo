import * as stylex from "@stylexjs/stylex"
import { AlertTriangle } from "@taiyomoe/ui/components/icons"
import { breakpoints, colors, consts, font, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { hazard } from "@/features/media/components/media-lockdown/lockdown.stylex"
import { m } from "@/paraglide/messages"

const slam = stylex.keyframes({
  "0%": { opacity: 0, rotate: "-11deg", scale: "2.1", translate: "0 -10%" },
  "60%": { opacity: 1, rotate: "-1.5deg", scale: "0.95", translate: "0 0" },
  "80%": { rotate: "-3deg", scale: "1.025" },
  "100%": { opacity: 1, rotate: "-2.5deg", scale: "1", translate: "0 0" },
})
const shockwave = stylex.keyframes({
  "0%": { opacity: 0, scale: "0.8" },
  "4%": { opacity: 0.85 },
  "100%": { opacity: 0, scale: "1.55" },
})
const styles = stylex.create({
  layer: {
    inset: 0,
    paddingInline: "1rem",
    alignItems: "center",
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
  },
  frame: {
    pointerEvents: "auto",
    position: "relative",
    width: "min(35rem, 100%)",
  },
  shockwave: {
    inset: 0,
    borderColor: hazard.yellow,
    borderRadius: "1.5rem",
    borderStyle: "solid",
    borderWidth: "3px",
    animationDuration: "650ms",
    animationFillMode: "both",
    animationName: { default: shockwave, [consts.reducedMotion]: "none" },
    animationTimingFunction: "cubic-bezier(0.2, 0.7, 0.3, 1)",
    opacity: 0,
    position: "absolute",
  },
  sign: {
    padding: "0.75rem",
    borderRadius: "1.5rem",
    animationFillMode: "both",
    animationName: { default: slam, [consts.reducedMotion]: "none" },
    animationTimingFunction: "cubic-bezier(0.55, 0, 0.35, 1)",
    backgroundColor: hazard.yellow,
    backgroundImage: hazard.thinStripes,
    boxShadow: `0 2.5rem 4rem -1rem color-mix(in srgb, ${colors.shadow} 75%, transparent), 0 0.75rem 1.5rem color-mix(in srgb, ${colors.shadow} 45%, transparent), inset 0 1px 0 color-mix(in srgb, ${colors.highlight} 35%, transparent)`,
    position: "relative",
    rotate: "-2.5deg",
  },
  panel: {
    borderRadius: "0.75rem",
    gap: "0.75rem",
    paddingInline: { default: "1.25rem", [breakpoints.sm]: "2.25rem" },
    alignItems: "center",
    backgroundColor: hazard.yellow,
    backgroundImage: `radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, ${colors.highlight} 28%, transparent), transparent 60%), linear-gradient(180deg, transparent 70%, color-mix(in srgb, ${colors.shadow} 8%, transparent))`,
    boxShadow: `inset 0 0 0 2px color-mix(in srgb, ${colors.shadow} 85%, transparent), inset 0 2px 0 3px color-mix(in srgb, ${colors.highlight} 25%, transparent)`,
    color: hazard.black,
    display: "flex",
    flexDirection: "column",
    position: "relative",
    textAlign: "center",
    paddingBottom: "1.75rem",
    paddingTop: "1.5rem",
  },
  rivet: {
    borderRadius: "50%",
    backgroundImage: hazard.rivet,
    boxShadow: `0 1px 1px color-mix(in srgb, ${colors.shadow} 50%, transparent)`,
    position: "absolute",
    height: "0.625rem",
    width: "0.625rem",
  },
  topLeft: { left: "0.75rem", top: "0.75rem" },
  topRight: { right: "0.75rem", top: "0.75rem" },
  bottomLeft: { bottom: "0.75rem", left: "0.75rem" },
  bottomRight: { bottom: "0.75rem", right: "0.75rem" },
  eyebrow: {
    margin: 0,
    borderRadius: "999px",
    gap: "0.5rem",
    paddingBlock: "0.375rem",
    paddingInline: "0.875rem",
    alignItems: "center",
    backgroundColor: hazard.black,
    color: hazard.yellow,
    display: "inline-flex",
    fontSize: "0.75rem",
    fontWeight: 800,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
  },
  title: {
    margin: 0,
    fontFamily: font.sans,
    fontSize: "clamp(4.5rem, 17cqmin, 8.5rem)",
    fontWeight: 900,
    letterSpacing: "-0.05em",
    lineHeight: 0.85,
    paddingInlineEnd: "0.05em",
    textShadow: `0 2px 0 color-mix(in srgb, ${colors.highlight} 35%, transparent)`,
  },
  description: {
    margin: 0,
    fontSize: "0.9375rem",
    fontWeight: 600,
    lineHeight: 1.5,
    textWrap: "pretty",
    maxWidth: "26rem",
  },
  actions: {
    gap: "0.5rem",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: "0.25rem",
  },
  action: {
    borderColor: hazard.black,
    borderRadius: "999px",
    borderStyle: "solid",
    borderWidth: "2px",
    paddingInline: "1.125rem",
    textDecoration: "none",
    alignItems: "center",
    display: "inline-flex",
    fontSize: "0.875rem",
    fontWeight: 700,
    // The links answer the press like the app's buttons do.
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: `${motion.hover}, ${motion.press}`,
    transitionProperty: "background-color, transform",
    transitionTimingFunction: `ease, ${motion.easeOut}`,
    height: "2.5rem",
  },
  // A tap fires a hover that sticks once the finger lifts, so only a real pointer tints them.
  primary: {
    backgroundColor: {
      default: hazard.black,
      [consts.hover]: { default: null, ":hover": hazard.blackHover },
    },
    color: hazard.yellow,
  },
  secondary: {
    backgroundColor: {
      default: "transparent",
      [consts.hover]: {
        default: null,
        ":hover": `color-mix(in srgb, ${hazard.black} 8%, transparent)`,
      },
    },
    color: hazard.black,
  },
  timing: (delay: string, duration: string) => ({
    animationDelay: delay,
    animationDuration: duration,
  }),
})

export function DmcaPlacard({
  mediaId,
  title,
  canEdit,
  delay,
  duration,
  impact,
}: {
  mediaId: string
  title: string
  canEdit: boolean
  delay: number
  duration: number
  impact: number
}) {
  return (
    <div sx={styles.layer}>
      <div sx={styles.frame}>
        <div aria-hidden sx={[styles.shockwave, styles.timing(`${impact}ms`, "650ms")]} />
        <section
          aria-label={m.media_locked_label({ title })}
          sx={[styles.sign, styles.timing(`${delay}ms`, `${duration}ms`)]}
        >
          <div sx={styles.panel}>
            <span aria-hidden sx={[styles.rivet, styles.topLeft]} />
            <span aria-hidden sx={[styles.rivet, styles.topRight]} />
            <span aria-hidden sx={[styles.rivet, styles.bottomLeft]} />
            <span aria-hidden sx={[styles.rivet, styles.bottomRight]} />
            <p sx={styles.eyebrow}>
              <AlertTriangle size={14} />
              {m.media_locked_eyebrow()}
              <AlertTriangle size={14} />
            </p>
            <h2 sx={styles.title}>DMCA</h2>
            <p sx={styles.description}>{m.media_locked_description()}</p>
            <div sx={styles.actions}>
              <Link {...stylex.props(styles.action, styles.primary)} to="/dmca">
                {m.media_locked_policy()}
              </Link>
              {canEdit ? (
                <Link
                  params={{ mediaId }}
                  {...stylex.props(styles.action, styles.secondary)}
                  to="/media/$mediaId/edit"
                >
                  {m.media_locked_edit()}
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
