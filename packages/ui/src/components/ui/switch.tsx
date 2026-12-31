import type React from "react"
import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import * as stylex from "@stylexjs/stylex"
import type { Sx } from "../../styles/sx"
import { switchMarker } from "../../styles/markers.stylex"
import { focus, switches } from "../../styles/recipes"
import { breakpoints, colors, radius, shadows } from "../../styles/tokens.stylex"
import { cn } from "../../utils/cn"
const styles = stylex.create({
  root: {
    "--thumb-size": {
      default: "1.25rem",
      [breakpoints.sm]: "1rem",
    },
    padding: "1px",
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: {
      "[data-checked]": colors.primary,
      default: colors.well,
    },
    boxShadow: {
      "[data-checked]": "none",
      default: shadows.sunken,
    },
    cursor: {
      "[data-disabled]": "not-allowed",
      default: null,
    },
    display: "inline-flex",
    flexShrink: 0,
    opacity: {
      "[data-disabled]": 0.64,
      default: 1,
    },
    transitionDuration: "200ms",
    transitionProperty: "background-color, box-shadow",
    transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
    height: "calc(var(--thumb-size) + 2px)",
    width: "calc(var(--thumb-size) * 2 - 2px)",
  },
})

export function Switch({
  className,
  sx,
  ...props
}: SwitchPrimitive.Root.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(focus.control, styles.root, switchMarker, sx)
  const thumbProps = stylex.props(switches.thumb)

  return (
    <SwitchPrimitive.Root
      className={cn(styleProps.className, className)}
      data-slot="switch"
      style={styleProps.style}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={thumbProps.className}
        data-slot="switch-thumb"
        style={thumbProps.style}
      />
    </SwitchPrimitive.Root>
  )
}

export { SwitchPrimitive }
