import type React from "react"
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
import * as stylex from "@stylexjs/stylex"
import { HotkeysProvider } from "@tanstack/react-hotkeys"
import { useId } from "react"
import type { Sx } from "../../styles/sx"
import { backdrop, surface } from "../../styles/recipes"
import {
  breakpoints,
  colors,
  consts,
  font,
  motion,
  radius,
  shadows,
  text,
} from "../../styles/tokens.stylex"
import { cn } from "../../utils/cn"

const styles = stylex.create({
  viewport: {
    inset: 0,
    padding: "1rem",
    // The popup hangs from a fixed bottom edge, a third of the screen up, and grows upward. A dialog
    // grows after a click on its footer, when a request error or a field error appears above it:
    // centred, or split 1fr/3fr as it was, the footer moved down under the pointer, and a second
    // click could land beside the button. Anchored at the bottom, the footer stays where it was
    // clicked, as it does in the phone sheet. The popup is pushed down by its auto top margin and
    // the bottom gap is a spacer that shrinks first: a tall alert uses up the top gap, then the
    // bottom one, and only scrolls inside once neither is left. (A grid with a `minmax(0, 33dvh)`
    // row shared the free space with the popup instead, and squeezed a short dialog into a scroll
    // on a short screen.)
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    position: "fixed",
    zIndex: 50,
    "::after": {
      content: '""',
      flexBasis: "33dvh",
      flexGrow: 0,
      flexShrink: 1,
      minHeight: 0,
    },
  },
  viewportBottomStick: {
    padding: {
      default: "1rem",
      [breakpoints.maxSm]: 0,
    },
    paddingTop: {
      default: null,
      [breakpoints.maxSm]: "3rem",
    },
    "::after": {
      flexBasis: {
        default: "33dvh",
        [breakpoints.maxSm]: 0,
      },
    },
  },
  popup: {
    borderColor: colors.border,
    borderRadius: radius.xxl,
    borderStyle: "solid",
    borderWidth: 1,
    backgroundClip: "border-box",
    backgroundColor: colors.popover,
    boxShadow: shadows.overlay,
    color: colors.popoverForeground,
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    // CSS calc() requires whitespace around the operators; without it the
    // whole declaration is dropped and the nested-dialog dim never runs.
    opacity: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: "calc(1 - var(--nested-dialogs))",
    },
    position: "relative",
    // A modal opens in place: it stays centred and only settles from 98%. Reduced motion keeps the
    // fade alone.
    scale: {
      default: null,
      [breakpoints.sm]: {
        "[data-ending-style]": { default: "98%", [consts.reducedMotion]: "1" },
        "[data-starting-style]": { default: "98%", [consts.reducedMotion]: "1" },
        default: "calc(1 - 0.1 * var(--nested-dialogs))",
      },
    },
    transformOrigin: "center",
    transitionDuration: {
      "[data-ending-style]": motion.exitLarge,
      default: motion.enterLarge,
    },
    transitionProperty: "scale, opacity, translate",
    transitionTimingFunction: motion.easeOut,
    willChange: "transform",
    marginTop: "auto",
    maxHeight: "100%",
    maxWidth: "32rem",
    minHeight: 0,
    minWidth: 0,
    width: "100%",
  },
  popupBottomStick: {
    borderRadius: {
      default: radius.xxl,
      [breakpoints.maxSm]: 0,
    },
    transformOrigin: {
      default: "center",
      [breakpoints.maxSm]: "bottom",
    },
    translate: {
      default: null,
      [breakpoints.maxSm]: {
        "[data-ending-style]": { default: "0 1rem", [consts.reducedMotion]: "0 0" },
        "[data-starting-style]": { default: "0 1rem", [consts.reducedMotion]: "0 0" },
        default: null,
      },
    },
    borderBottomWidth: {
      default: null,
      [breakpoints.maxSm]: 0,
    },
    borderLeftWidth: {
      default: null,
      [breakpoints.maxSm]: 0,
    },
    borderRightWidth: {
      default: null,
      [breakpoints.maxSm]: 0,
    },
    maxWidth: {
      default: "32rem",
      [breakpoints.maxSm]: "none",
    },
    // Pinned to the bottom edge on a phone, so the actions clear the home indicator.
    paddingBottom: {
      default: null,
      [breakpoints.maxSm]: "env(safe-area-inset-bottom, 0px)",
    },
    "::before": {
      display: {
        default: null,
        [breakpoints.maxSm]: "none",
      },
    },
  },
  header: {
    padding: "1.5rem",
    gap: "0.5rem",
    display: "flex",
    flexDirection: "column",
    textAlign: {
      default: "center",
      [breakpoints.sm]: "left",
    },
    paddingBottom: {
      default: "1rem",
      [breakpoints.sm]: "1.5rem",
    },
  },
  footer: {
    gap: "0.5rem",
    paddingInline: "1.5rem",
    display: "flex",
    flexDirection: {
      default: "column-reverse",
      [breakpoints.sm]: "row",
    },
    justifyContent: {
      default: null,
      [breakpoints.sm]: "flex-end",
    },
    borderBottomLeftRadius: {
      default: null,
      [breakpoints.sm]: `calc(${radius.xxl} - 1px)`,
    },
    borderBottomRightRadius: {
      default: null,
      [breakpoints.sm]: `calc(${radius.xxl} - 1px)`,
    },
  },
  footerDefault: {
    paddingBlock: "1rem",
    backgroundColor: `color-mix(in srgb, ${colors.muted} 72%, transparent)`,
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: 1,
  },
  footerBare: {
    paddingBottom: "1.5rem",
  },
  title: {
    fontFamily: font.heading,
    fontSize: text.xl,
    fontWeight: 600,
    lineHeight: 1,
    // A name without spaces wraps instead of running out of the dialog.
    overflowWrap: "anywhere",
  },
  description: {
    color: colors.mutedForeground,
    fontSize: "0.875rem",
    lineHeight: "1.25rem",
    overflowWrap: "anywhere",
  },
})

export const AlertDialogCreateHandle: typeof AlertDialogPrimitive.createHandle =
  AlertDialogPrimitive.createHandle

export const AlertDialog: typeof AlertDialogPrimitive.Root = AlertDialogPrimitive.Root

export const AlertDialogPortal: typeof AlertDialogPrimitive.Portal = AlertDialogPrimitive.Portal

export function AlertDialogTrigger(props: AlertDialogPrimitive.Trigger.Props): React.ReactElement {
  return (
    <AlertDialogPrimitive.Trigger
      {...(props.render === undefined && { "data-slot": "alert-dialog-trigger" })}
      {...props}
    />
  )
}

export function AlertDialogBackdrop({
  className,
  sx,
  ...props
}: AlertDialogPrimitive.Backdrop.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(backdrop.base, backdrop.fade, sx)

  return (
    <AlertDialogPrimitive.Backdrop
      className={cn(styleProps.className, className)}
      data-slot="alert-dialog-backdrop"
      style={styleProps.style}
      {...props}
    />
  )
}

export function AlertDialogViewport({
  className,
  sx,
  ...props
}: AlertDialogPrimitive.Viewport.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.viewport, sx)

  return (
    <AlertDialogPrimitive.Viewport
      className={cn(styleProps.className, className)}
      data-slot="alert-dialog-viewport"
      style={styleProps.style}
      {...props}
    />
  )
}

export function AlertDialogPopup({
  className,
  children,
  bottomStickOnMobile = true,
  portalProps,
  sx,
  ...props
}: AlertDialogPrimitive.Popup.Props & {
  bottomStickOnMobile?: boolean
  portalProps?: AlertDialogPrimitive.Portal.Props
  sx?: Sx
}): React.ReactElement {
  const scope = `alert-dialog-${useId()}`
  const styleProps = stylex.props(
    surface.raisedEdge,
    styles.popup,
    bottomStickOnMobile && styles.popupBottomStick,
    sx,
  )

  return (
    <AlertDialogPortal {...portalProps}>
      <AlertDialogBackdrop />
      <AlertDialogViewport sx={bottomStickOnMobile ? styles.viewportBottomStick : undefined}>
        <AlertDialogPrimitive.Popup
          className={cn(styleProps.className, className)}
          data-slot="alert-dialog-popup"
          style={styleProps.style}
          {...props}
        >
          <HotkeysProvider exclusive scope={scope}>
            {children}
          </HotkeysProvider>
        </AlertDialogPrimitive.Popup>
      </AlertDialogViewport>
    </AlertDialogPortal>
  )
}

export function AlertDialogHeader({
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.header, sx)

  return (
    <div
      className={cn(styleProps.className, className)}
      data-slot="alert-dialog-header"
      style={styleProps.style}
      {...props}
    />
  )
}

export function AlertDialogFooter({
  className,
  variant = "default",
  sx,
  ...props
}: React.ComponentProps<"div"> & {
  variant?: "default" | "bare"
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(
    styles.footer,
    variant === "default" && styles.footerDefault,
    variant === "bare" && styles.footerBare,
    sx,
  )

  return (
    <div
      className={cn(styleProps.className, className)}
      data-slot="alert-dialog-footer"
      data-variant={variant}
      style={styleProps.style}
      {...props}
    />
  )
}

export function AlertDialogTitle({
  className,
  sx,
  ...props
}: AlertDialogPrimitive.Title.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.title, sx)

  return (
    <AlertDialogPrimitive.Title
      className={cn(styleProps.className, className)}
      data-slot="alert-dialog-title"
      style={styleProps.style}
      {...props}
    />
  )
}

export function AlertDialogDescription({
  className,
  sx,
  ...props
}: AlertDialogPrimitive.Description.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.description, sx)

  return (
    <AlertDialogPrimitive.Description
      className={cn(styleProps.className, className)}
      data-slot="alert-dialog-description"
      style={styleProps.style}
      {...props}
    />
  )
}

export function AlertDialogClose(props: AlertDialogPrimitive.Close.Props): React.ReactElement {
  return <AlertDialogPrimitive.Close data-slot="alert-dialog-close" {...props} />
}

export {
  AlertDialogPrimitive,
  AlertDialogBackdrop as AlertDialogOverlay,
  AlertDialogPopup as AlertDialogContent,
}
