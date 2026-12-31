import type React from "react"
import * as stylex from "@stylexjs/stylex"
import type { Sx } from "../../styles/sx"
import { colors, consts, radius } from "../../styles/tokens.stylex"
import { cn } from "../../utils/cn"

const shimmer = stylex.keyframes({
  to: { backgroundPosition: "-200% 0" },
})
const styles = stylex.create({
  base: {
    backgroundPosition: "0 0",
    borderRadius: radius.sm,
    animationDelay: "-1s",
    animationDuration: "2s",
    animationIterationCount: "infinite",
    // The shimmer is decoration that never stops; reduced motion keeps the plain placeholder.
    animationName: { default: shimmer, [consts.reducedMotion]: "none" },
    animationTimingFunction: "linear",
    backgroundAttachment: "fixed",
    backgroundColor: colors.skeleton,
    backgroundImage: `linear-gradient(120deg, transparent 40%, ${colors.skeletonHighlight}, transparent 60%)`,
    backgroundSize: "200% 100%",
  },
  // Before the caller's `sx`, which may hide the line at some widths.
  lineDisplay: {
    display: "flex",
  },
  // After the caller's `sx`, which brings the text's typography: whatever that style does to
  // size real text, the box stays one line tall.
  line: {
    alignItems: "center",
    height: "1lh",
    minWidth: 0,
  },
  bar: {
    borderRadius: radius.full,
    height: "0.7em",
    width: "100%",
  },
})

/**
 * A placeholder for content that is still loading. Size it with `sx` to the box of what it
 * stands for.
 *
 * With `text`, it stands for a line of text: a box one line-height (`1lh`) tall, with a bar about
 * as tall as the text's capitals (`0.7em`) centred in it. Give it the typography of the text it
 * replaces through `sx` (usually that text's own style, plus a width), so the line that arrives
 * takes exactly the room the placeholder held. A bar sized to the font size alone came up a few
 * pixels short on every line, and the page under it jumped by that much when the text arrived.
 * Leave a line clamp's `display` out of that style: the box is a flex row that centres the bar.
 */
export function Skeleton({
  className,
  sx,
  text = false,
  ...props
}: React.ComponentProps<"div"> & {
  sx?: Sx
  text?: boolean
}): React.ReactElement {
  if (text) {
    const lineProps = stylex.props(styles.lineDisplay, sx, styles.line)
    const barProps = stylex.props(styles.base, styles.bar)

    return (
      <div
        className={cn(lineProps.className, className)}
        data-slot="skeleton"
        style={lineProps.style}
        {...props}
      >
        <div className={barProps.className} style={barProps.style} />
      </div>
    )
  }

  const styleProps = stylex.props(styles.base, sx)

  return (
    <div
      className={cn(styleProps.className, className)}
      data-slot="skeleton"
      style={styleProps.style}
      {...props}
    />
  )
}
