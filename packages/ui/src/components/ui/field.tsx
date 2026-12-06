import type React from "react"
import type { ReactNode } from "react"
import { Field as FieldPrimitive } from "@base-ui/react/field"
import * as stylex from "@stylexjs/stylex"
import type { Sx } from "../../styles/sx"
import { breakpoints, colors } from "../../styles/tokens.stylex"
import { cn } from "../../utils/cn"

const styles = stylex.create({
  root: {
    gap: "0.5rem",
    alignItems: "flex-start",
    display: "flex",
    flexDirection: "column",
  },
  label: {
    gap: "0.5rem",
    alignItems: "center",
    color: colors.foreground,
    display: "inline-flex",
    fontSize: {
      default: "1rem",
      [breakpoints.sm]: "0.875rem",
    },
    fontWeight: 500,
    lineHeight: {
      default: "1.125rem",
      [breakpoints.sm]: "1rem",
    },
    opacity: {
      "[data-disabled]": 0.64,
      default: 1,
    },
  },
  item: {
    display: "flex",
  },
  description: {
    color: colors.mutedForeground,
    fontSize: "0.75rem",
    lineHeight: "1rem",
    // A long unbroken name, email or URL wraps instead of widening its container.
    overflowWrap: "anywhere",
  },
  error: {
    color: colors.destructiveForeground,
    fontSize: "0.75rem",
    lineHeight: "1rem",
    overflowWrap: "anywhere",
  },
  // One line of the message type, held while there is nothing to say.
  blank: {
    minHeight: "1rem",
  },
})

export function Field({
  className,
  sx,
  ...props
}: FieldPrimitive.Root.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.root, sx)

  return (
    <FieldPrimitive.Root
      className={cn(styleProps.className, className)}
      data-slot="field"
      style={styleProps.style}
      {...props}
    />
  )
}

export function FieldLabel({
  className,
  sx,
  ...props
}: FieldPrimitive.Label.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.label, sx)

  return (
    <FieldPrimitive.Label
      className={cn(styleProps.className, className)}
      data-slot="field-label"
      style={styleProps.style}
      {...props}
    />
  )
}

export function FieldItem({
  className,
  sx,
  ...props
}: FieldPrimitive.Item.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.item, sx)

  return (
    <FieldPrimitive.Item
      className={cn(styleProps.className, className)}
      data-slot="field-item"
      style={styleProps.style}
      {...props}
    />
  )
}

export function FieldDescription({
  className,
  sx,
  ...props
}: FieldPrimitive.Description.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.description, sx)

  return (
    <FieldPrimitive.Description
      className={cn(styleProps.className, className)}
      data-slot="field-description"
      style={styleProps.style}
      {...props}
    />
  )
}

export function FieldError({
  className,
  sx,
  ...props
}: FieldPrimitive.Error.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.error, sx)

  return (
    <FieldPrimitive.Error
      className={cn(styleProps.className, className)}
      data-slot="field-error"
      style={styleProps.style}
      {...props}
    />
  )
}

const isShown = (node: ReactNode) =>
  node !== null && node !== undefined && node !== false && node !== ""

/**
 * The line under a control: its hint, replaced by its error when there is one, and an empty line
 * of the same height when there is neither.
 *
 * Every field error in the app goes through this one line, and it is always there. An error
 * shows up as the user fixes or leaves a field, often while they are reaching for the submit
 * button below it, and a message that adds a line would push that button, and every field in
 * between, away from the pointer. Swapping the hint for the error, or filling a line already
 * held, changes no height. (Request errors, which no field owns, show in the web app's
 * `ErrorAlert` or `ErrorStatus`, placed where they push no button: see `error-alert.tsx` there,
 * and `dialog.tsx` for how a dialog keeps its footer still.)
 */
export function FieldMessage({
  description,
  error,
  sx,
}: {
  description?: ReactNode
  error?: ReactNode
  sx?: Sx
}): React.ReactElement {
  if (isShown(error)) {
    return (
      <FieldError match sx={sx}>
        {error}
      </FieldError>
    )
  }

  if (isShown(description)) {
    return <FieldDescription sx={sx}>{description}</FieldDescription>
  }

  // A plain, hidden line rather than an empty `FieldDescription`, which would still describe the
  // control to assistive technology.
  const styleProps = stylex.props(styles.description, styles.blank, sx)

  return <div aria-hidden data-slot="field-message" {...styleProps} />
}

export const FieldControl: typeof FieldPrimitive.Control = FieldPrimitive.Control

export const FieldValidity: typeof FieldPrimitive.Validity = FieldPrimitive.Validity

export { FieldPrimitive }
