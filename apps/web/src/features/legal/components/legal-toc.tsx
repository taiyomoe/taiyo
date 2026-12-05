import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import type { LegalSection } from "@/features/legal/components/legal-page"

const styles = stylex.create({
  // Stuck, the list scrolls on its own once it is taller than the screen below the nav: a sticky
  // box taller than the viewport keeps its last rows out of reach until the page ends.
  toc: {
    overscrollBehavior: "contain",
    position: { default: "static", [breakpoints.lg]: "sticky" },
    maxHeight: { default: null, [breakpoints.lg]: "calc(100svh - 8.5rem)" },
    overflowY: { default: null, [breakpoints.lg]: "auto" },
    top: "6.5rem",
  },
  tocLabel: {
    color: `color-mix(in srgb, ${scene.paper} 40%, transparent)`,
    fontSize: "0.6875rem",
    fontWeight: 800,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    marginBottom: "0.875rem",
  },
  tocList: {
    margin: 0,
    padding: 0,
    display: "flex",
    flexDirection: "column",
    listStyleType: "none",
  },
  // The padding stands in for the gap between items, so the whole row is the link; a finger
  // gets taller rows than a mouse.
  tocLink: {
    paddingBlock: { default: "0.21875rem", [consts.pointerCoarse]: "0.5rem" },
    color: {
      default: `color-mix(in srgb, ${scene.paper} 58%, transparent)`,
      // A tap fires a hover that sticks until the next tap elsewhere.
      ":hover": { default: null, [consts.hover]: scene.goldLight },
    },
    display: "block",
    fontSize: "0.875rem",
    lineHeight: 1.45,
    textDecorationLine: "none",
    transitionDuration: motion.hover,
    transitionProperty: "color",
    transitionTimingFunction: "ease",
  },
})

export const LegalToc = ({ sections }: { sections: LegalSection[] }) => (
  <nav sx={styles.toc} aria-label="On this page">
    <div sx={styles.tocLabel}>On this page</div>
    <ol sx={styles.tocList}>
      {sections.map((section) => (
        <li key={section.id}>
          <a href={`#${section.id}`} sx={styles.tocLink}>
            {section.heading}
          </a>
        </li>
      ))}
    </ol>
  </nav>
)
