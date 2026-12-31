import type React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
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
import { Close } from "../icons"
import { Button } from "./button"
import { ScrollArea } from "./scroll-area"

const styles = stylex.create({
  viewport: {
    inset: 0,
    padding: "1rem",
    // The popup hangs from a fixed bottom edge, a third of the screen up, and grows upward. A dialog
    // grows after a click on its footer, when a request error or a field error appears above it:
    // centred, or split 1fr/3fr as it was, the footer moved down under the pointer, and a second
    // click could land beside the button. Anchored at the bottom, the footer stays where it was
    // clicked, as it does in the phone sheet. The popup is pushed down by its auto top margin and
    // the bottom gap is a spacer that shrinks first: a tall dialog uses up the top gap, then the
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
    outlineStyle: "none",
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
  closeButton: {
    position: "absolute",
    right: "0.5rem",
    top: "0.5rem",
  },
  header: {
    padding: "1.5rem",
    gap: "0.5rem",
    display: "flex",
    flexDirection: "column",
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
    paddingTop: "1rem",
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
  panel: {
    padding: "1.5rem",
  },
})

export const DialogCreateHandle: typeof DialogPrimitive.createHandle = DialogPrimitive.createHandle

export const Dialog: typeof DialogPrimitive.Root = DialogPrimitive.Root

export const DialogPortal: typeof DialogPrimitive.Portal = DialogPrimitive.Portal

export function DialogTrigger(props: DialogPrimitive.Trigger.Props): React.ReactElement {
  return (
    <DialogPrimitive.Trigger
      {...(props.render === undefined && { "data-slot": "dialog-trigger" })}
      {...props}
    />
  )
}

export function DialogClose(props: DialogPrimitive.Close.Props): React.ReactElement {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

export function DialogBackdrop({
  className,
  sx,
  ...props
}: DialogPrimitive.Backdrop.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(backdrop.base, backdrop.fade, sx)

  return (
    <DialogPrimitive.Backdrop
      className={cn(styleProps.className, className)}
      data-slot="dialog-backdrop"
      style={styleProps.style}
      {...props}
    />
  )
}

export function DialogViewport({
  className,
  sx,
  ...props
}: DialogPrimitive.Viewport.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.viewport, sx)

  return (
    <DialogPrimitive.Viewport
      className={cn(styleProps.className, className)}
      data-slot="dialog-viewport"
      style={styleProps.style}
      {...props}
    />
  )
}

export function DialogPopup({
  className,
  children,
  showCloseButton = true,
  bottomStickOnMobile = true,
  closeProps,
  portalProps,
  sx,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  bottomStickOnMobile?: boolean
  closeProps?: DialogPrimitive.Close.Props
  portalProps?: DialogPrimitive.Portal.Props
  sx?: Sx
}): React.ReactElement {
  const scope = `dialog-${useId()}`
  const styleProps = stylex.props(
    surface.raisedEdge,
    styles.popup,
    bottomStickOnMobile && styles.popupBottomStick,
    sx,
  )

  return (
    <DialogPortal {...portalProps}>
      <DialogBackdrop />
      <DialogViewport sx={bottomStickOnMobile ? styles.viewportBottomStick : undefined}>
        <DialogPrimitive.Popup
          className={cn(styleProps.className, className)}
          data-slot="dialog-popup"
          style={styleProps.style}
          {...props}
        >
          <HotkeysProvider exclusive scope={scope}>
            {children}
          </HotkeysProvider>
          {showCloseButton && (
            <DialogPrimitive.Close
              aria-label="Close"
              render={<Button size="icon" sx={styles.closeButton} variant="ghost" />}
              {...closeProps}
            >
              <Close />
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Popup>
      </DialogViewport>
    </DialogPortal>
  )
}

export function DialogHeader({
  className,
  render,
  sx,
  ...props
}: useRender.ComponentProps<"div"> & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.header, sx)
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-slot": "dialog-header",
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  })
}

export function DialogFooter({
  className,
  variant = "default",
  render,
  sx,
  ...props
}: useRender.ComponentProps<"div"> & {
  variant?: "default" | "bare"
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(
    styles.footer,
    variant === "default" && styles.footerDefault,
    variant === "bare" && styles.footerBare,
    sx,
  )
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-slot": "dialog-footer",
    "data-variant": variant,
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  })
}

export function DialogTitle({
  className,
  sx,
  ...props
}: DialogPrimitive.Title.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.title, sx)

  return (
    <DialogPrimitive.Title
      className={cn(styleProps.className, className)}
      data-slot="dialog-title"
      style={styleProps.style}
      {...props}
    />
  )
}

export function DialogDescription({
  className,
  sx,
  ...props
}: DialogPrimitive.Description.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.description, sx)

  return (
    <DialogPrimitive.Description
      className={cn(styleProps.className, className)}
      data-slot="dialog-description"
      style={styleProps.style}
      {...props}
    />
  )
}

export function DialogPanel({
  className,
  scrollFade = true,
  render,
  sx,
  ...props
}: useRender.ComponentProps<"div"> & {
  scrollFade?: boolean
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.panel, sx)
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-slot": "dialog-panel",
    style: styleProps.style,
  }

  return (
    <ScrollArea scrollFade={scrollFade}>
      {useRender({
        defaultTagName: "div",
        props: mergeProps<"div">(defaultProps, props),
        render,
      })}
    </ScrollArea>
  )
}

export { DialogPrimitive, DialogBackdrop as DialogOverlay, DialogPopup as DialogContent }
