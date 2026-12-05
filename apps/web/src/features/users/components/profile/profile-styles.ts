import * as stylex from "@stylexjs/stylex"
import { sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, font } from "@taiyomoe/ui/styles/tokens.stylex"
import { layout } from "@/components/layout/layout.stylex"

export const profileStyles = stylex.create({
  root: {
    isolation: "isolate",
    position: "relative",
    paddingBottom: "4rem",
  },
  container: {
    gap: "1.75rem",
    marginInline: "auto",
    paddingInline: layout.gutter,
    display: "flex",
    flexDirection: "column",
    maxWidth: layout.pageWidth,
    width: "100%",
  },
  card: {
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: 1,
    paddingTop: "1.25rem",
  },
  flush: {
    borderTopWidth: 0,
    paddingTop: 0,
  },
  sectionTitle: {
    margin: 0,
    color: colors.foreground,
    fontSize: "1rem",
    fontWeight: 600,
    lineHeight: 1.4,
  },
  // The header's name and handle, which the skeleton sets its lines in, so they are the height
  // of the text that replaces them.
  headerName: {
    margin: 0,
    fontFamily: sceneFont.display,
    fontSize: { default: "1.75rem", [breakpoints.md]: "2.25rem" },
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
    lineHeight: 1.15,
    overflowWrap: "anywhere",
  },
  headerHandle: {
    color: colors.mutedForeground,
    fontSize: "0.9375rem",
    overflowWrap: "anywhere",
    marginTop: "-0.25rem",
  },
  empty: {
    margin: 0,
    color: colors.mutedForeground,
    fontSize: "0.9375rem",
    // These messages carry the profile's name, which can be one long unbroken word.
    overflowWrap: "anywhere",
  },
})
