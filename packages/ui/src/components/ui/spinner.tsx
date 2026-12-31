import type React from "react"
import * as stylex from "@stylexjs/stylex"
import { type IconProps, Spinner as SpinnerIcon } from "../icons"

const spin = stylex.keyframes({
  from: { transform: "rotate(0deg)" },
  to: { transform: "rotate(360deg)" },
})
const styles = stylex.create({
  base: {
    animationDuration: "1s",
    animationIterationCount: "infinite",
    animationName: spin,
    animationTimingFunction: "linear",
    color: "currentColor",
  },
})

export function Spinner({ sx, ...props }: IconProps): React.ReactElement {
  return <SpinnerIcon aria-label="Loading" role="status" sx={[styles.base, sx]} {...props} />
}
