import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, consts } from "@taiyomoe/ui/styles/tokens.stylex"
import type { LegalSection } from "@/features/legal/components/legal-page"

const styles = stylex.create({
  toc: {
    position: { default: "static", [breakpoints.lg]: "sticky" },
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
      ":hover": scene.goldLight,
    },
    display: "block",
    fontSize: "0.875rem",
    lineHeight: 1.45,
    textDecorationLine: "none",
    transitionDuration: "150ms",
    transitionProperty: "color",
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
