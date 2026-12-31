import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, colors, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"

const styles = stylex.create({
  card: {
    padding: "1.25rem",
    borderColor: colors.border,
    borderRadius: radius.xxxl,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "1.25rem",
    backgroundColor: colors.card,
    boxShadow: shadows.raised,
    display: "flex",
    flexDirection: "column",
    maxWidth: "34rem",
    width: "100%",
  },
  heading: {
    gap: "1rem",
    alignItems: "center",
    display: "flex",
  },
  cover: {
    borderRadius: radius.md,
    aspectRatio: "2 / 3",
    flexShrink: 0,
    width: "3.5rem",
  },
  // The text placeholders are lines in the type of the text they stand for, spaced like it: the
  // heading's 0.8125rem eyebrow and 1.375rem title, two lines of the 0.9375rem description at its
  // 1.55 line height, and one line of the 0.8125rem warning.
  headingText: {
    gap: "0.25rem",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
  },
  eyebrow: {
    fontSize: "0.8125rem",
    width: "45%",
  },
  title: {
    fontSize: "1.375rem",
    width: "75%",
  },
  text: {
    fontSize: "0.9375rem",
    lineHeight: 1.55,
  },
  textEnd: {
    width: "60%",
  },
  // The destination card: its padding around the host and URL lines.
  destination: {
    borderRadius: radius.md,
    height: "4.5rem",
  },
  warning: {
    fontSize: "0.8125rem",
    lineHeight: 1.5,
    width: "85%",
  },
  actions: {
    gap: "0.5rem",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  button: {
    borderRadius: "999px",
    height: { default: "2.25rem", [breakpoints.sm]: "2rem" },
    width: "6rem",
  },
  continueButton: {
    width: "10rem",
  },
})

export function ChapterSourceSkeleton() {
  return (
    <div aria-hidden sx={styles.card}>
      <div sx={styles.heading}>
        <Skeleton sx={styles.cover} />
        <div sx={styles.headingText}>
          <Skeleton sx={styles.eyebrow} text />
          <Skeleton sx={styles.title} text />
        </div>
      </div>
      <div>
        <Skeleton sx={styles.text} text />
        <Skeleton sx={[styles.text, styles.textEnd]} text />
      </div>
      <Skeleton sx={styles.destination} />
      <Skeleton sx={styles.warning} text />
      <div sx={styles.actions}>
        <Skeleton sx={styles.button} />
        <Skeleton sx={[styles.button, styles.continueButton]} />
      </div>
    </div>
  )
}
