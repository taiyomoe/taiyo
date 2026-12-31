import type React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import * as stylex from "@stylexjs/stylex"
import type { Sx } from "../../styles/sx"
import { focus, tap } from "../../styles/recipes"
import { breakpoints, colors, consts, radius } from "../../styles/tokens.stylex"
import { cn } from "../../utils/cn"

export type BadgeVariant =
  | "default"
  | "destructive"
  | "error"
  | "info"
  | "outline"
  | "secondary"
  | "success"
  | "warning"

export type BadgeSize = "default" | "lg" | "sm"

const styles = stylex.create({
  base: {
    "--taiyo-icon-size": { default: "0.875rem", [breakpoints.sm]: "0.75rem" },
    borderColor: "transparent",
    borderRadius: radius.full,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.25rem",
    alignItems: "center",
    display: "inline-flex",
    flexShrink: 0,
    // Badges often hold a count that updates in place; equal-width digits keep the badge, and
    // whatever sits after it, from shifting when the count changes.
    fontVariantNumeric: "tabular-nums",
    fontWeight: 500,
    justifyContent: "center",
    opacity: {
      default: 1,
      ":disabled": 0.64,
    },
    pointerEvents: {
      default: null,
      ":disabled": "none",
    },
    position: "relative",
    transitionProperty: "box-shadow, background-color, border-color",
    whiteSpace: "nowrap",
  },
  interactive: {
    cursor: "pointer",
  },
})
const variantStyles = stylex.create({
  default: {
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
  },
  destructive: {
    backgroundColor: colors.destructive,
    color: colors.onDestructive,
  },
  error: {
    backgroundColor: `color-mix(in srgb, ${colors.destructive} 8%, transparent)`,
    color: colors.destructiveForeground,
  },
  info: {
    backgroundColor: `color-mix(in srgb, ${colors.info} 8%, transparent)`,
    color: colors.infoForeground,
  },
  outline: {
    borderColor: colors.input,
    backgroundClip: "padding-box",
    backgroundColor: colors.chip,
    color: colors.foreground,
  },
  secondary: {
    backgroundColor: colors.secondary,
    color: colors.secondaryForeground,
  },
  success: {
    backgroundColor: `color-mix(in srgb, ${colors.success} 8%, transparent)`,
    color: colors.successForeground,
  },
  warning: {
    backgroundColor: `color-mix(in srgb, ${colors.warning} 8%, transparent)`,
    color: colors.warningForeground,
  },
})
const hoverStyles = stylex.create({
  default: {
    backgroundColor: {
      default: colors.primary,
      ":hover": {
        default: null,
        [consts.hover]: `color-mix(in srgb, ${colors.primary} 90%, transparent)`,
      },
    },
  },
  destructive: {
    backgroundColor: {
      default: colors.destructive,
      ":hover": {
        default: null,
        [consts.hover]: `color-mix(in srgb, ${colors.destructive} 90%, transparent)`,
      },
    },
  },
  outline: {
    backgroundColor: {
      default: colors.chip,
      ":hover": { default: null, [consts.hover]: colors.chipHover },
    },
  },
  secondary: {
    backgroundColor: {
      default: colors.secondary,
      ":hover": {
        default: null,
        [consts.hover]: `color-mix(in srgb, ${colors.secondary} 90%, transparent)`,
      },
    },
  },
})
const sizeStyles = stylex.create({
  default: {
    paddingInline: "calc(0.5rem - 1px)",
    fontSize: {
      default: "0.875rem",
      [breakpoints.sm]: "0.75rem",
    },
    height: {
      default: "1.375rem",
      [breakpoints.sm]: "1.125rem",
    },
    minWidth: {
      default: "1.375rem",
      [breakpoints.sm]: "1.125rem",
    },
  },
  lg: {
    paddingInline: "calc(0.625rem - 1px)",
    fontSize: {
      default: "1rem",
      [breakpoints.sm]: "0.875rem",
    },
    height: {
      default: "1.625rem",
      [breakpoints.sm]: "1.375rem",
    },
    minWidth: {
      default: "1.625rem",
      [breakpoints.sm]: "1.375rem",
    },
  },
  sm: {
    paddingInline: "calc(0.375rem - 1px)",
    fontSize: {
      default: "0.75rem",
      [breakpoints.sm]: "0.625rem",
    },
    height: {
      default: "1.25rem",
      [breakpoints.sm]: "1rem",
    },
    minWidth: {
      default: "1.25rem",
      [breakpoints.sm]: "1rem",
    },
  },
})
const VARIANT_STYLE = {
  default: variantStyles.default,
  destructive: variantStyles.destructive,
  error: variantStyles.error,
  info: variantStyles.info,
  outline: variantStyles.outline,
  secondary: variantStyles.secondary,
  success: variantStyles.success,
  warning: variantStyles.warning,
} as const
const HOVER_STYLE: Partial<Record<BadgeVariant, stylex.StyleXStyles>> = {
  default: hoverStyles.default,
  destructive: hoverStyles.destructive,
  outline: hoverStyles.outline,
  secondary: hoverStyles.secondary,
}
const SIZE_STYLE = {
  default: sizeStyles.default,
  lg: sizeStyles.lg,
  sm: sizeStyles.sm,
} as const

export function Badge({
  className,
  variant = "default",
  size = "default",
  render,
  sx,
  ...props
}: useRender.ComponentProps<"span"> & {
  variant?: BadgeVariant
  size?: BadgeSize
  sx?: Sx
}): React.ReactElement {
  const interactive = Boolean(render)
  const styleProps = stylex.props(
    focus.control,
    styles.base,
    VARIANT_STYLE[variant],
    SIZE_STYLE[size],
    interactive && tap.target,
    interactive && styles.interactive,
    interactive && HOVER_STYLE[variant],
    sx,
  )
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-slot": "badge",
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(defaultProps, props),
    render,
  })
}
