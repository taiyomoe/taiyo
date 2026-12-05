import type React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import * as stylex from "@stylexjs/stylex"
import { HotkeysProvider } from "@tanstack/react-hotkeys"
import { useId } from "react"
import type { Sx } from "../../styles/sx"
import { backdrop } from "../../styles/recipes"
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

type SheetSide = "right" | "left" | "top" | "bottom"
type SheetVariant = "default" | "inset"

const styles = stylex.create({
  viewport: {
    inset: 0,
    display: "grid",
    position: "fixed",
    zIndex: 50,
  },
  popup: {
    backgroundClip: "border-box",
    backgroundColor: colors.popover,
    boxShadow: shadows.overlay,
    color: colors.popoverForeground,
    display: "flex",
    flexDirection: "column",
    // The sheet slides in whole from its edge, so it is opaque the whole way. Reduced motion swaps
    // the slide for a fade in place.
    opacity: {
      "[data-ending-style]": { default: null, [consts.reducedMotion]: 0 },
      "[data-starting-style]": { default: null, [consts.reducedMotion]: 0 },
      default: 1,
    },
    position: "relative",
    // A panel this large travels on the drawer's curve: quick to start and a long, soft settle.
    transitionDuration: {
      "[data-ending-style]": motion.slide,
      default: motion.drawerEnter,
    },
    transitionProperty: "opacity, translate",
    transitionTimingFunction: motion.drawerEase,
    willChange: "transform",
    maxHeight: "100%",
    minHeight: 0,
    minWidth: 0,
    width: "100%",
    "::before": {
      inset: 0,
      borderRadius: "inherit",
      boxShadow: shadows.edge,
      content: '""',
      display: {
        default: null,
        [breakpoints.maxSm]: "none",
      },
      pointerEvents: "none",
      position: "absolute",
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
    // A long unbroken name or URL in a title wraps instead of widening the sheet.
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
const viewportSideStyles = stylex.create({
  bottom: {
    display: "grid",
    gridTemplateRows: "1fr auto",
    paddingTop: "3rem",
  },
  top: {
    display: "grid",
    gridTemplateRows: "auto 1fr",
    paddingBottom: "3rem",
  },
  left: {
    display: "flex",
    justifyContent: "flex-start",
  },
  right: {
    display: "flex",
    justifyContent: "flex-end",
  },
})
const viewportVariantStyles = stylex.create({
  inset: {
    padding: {
      default: null,
      [breakpoints.sm]: "1rem",
    },
  },
})
const popupSideStyles = stylex.create({
  bottom: {
    gridRowStart: "2",
    translate: {
      // Starts fully past its edge (the extra 1rem clears the inset gap and the shadow), and its
      // padding keeps the content clear of the notch or the home indicator on that side.
      "[data-ending-style]": { default: "0 calc(100% + 1rem)", [consts.reducedMotion]: "0 0" },
      "[data-starting-style]": { default: "0 calc(100% + 1rem)", [consts.reducedMotion]: "0 0" },
      default: null,
    },
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: 1,
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
  },
  top: {
    translate: {
      "[data-ending-style]": { default: "0 calc(-100% - 1rem)", [consts.reducedMotion]: "0 0" },
      "[data-starting-style]": { default: "0 calc(-100% - 1rem)", [consts.reducedMotion]: "0 0" },
      default: null,
    },
    borderBottomColor: colors.border,
    borderBottomStyle: "solid",
    borderBottomWidth: 1,
    paddingTop: "env(safe-area-inset-top, 0px)",
  },
  left: {
    translate: {
      "[data-ending-style]": { default: "calc(-100% - 1rem) 0", [consts.reducedMotion]: "0 0" },
      "[data-starting-style]": { default: "calc(-100% - 1rem) 0", [consts.reducedMotion]: "0 0" },
      default: null,
    },
    borderRightColor: colors.border,
    borderRightStyle: "solid",
    borderRightWidth: 1,
    maxWidth: "28rem",
    paddingLeft: "env(safe-area-inset-left, 0px)",
    width: "calc(100% - 3rem)",
  },
  right: {
    gridColumnStart: "2",
    translate: {
      "[data-ending-style]": { default: "calc(100% + 1rem) 0", [consts.reducedMotion]: "0 0" },
      "[data-starting-style]": { default: "calc(100% + 1rem) 0", [consts.reducedMotion]: "0 0" },
      default: null,
    },
    borderLeftColor: colors.border,
    borderLeftStyle: "solid",
    borderLeftWidth: 1,
    maxWidth: "28rem",
    paddingRight: "env(safe-area-inset-right, 0px)",
    width: "calc(100% - 3rem)",
  },
})
const popupVariantStyles = stylex.create({
  inset: {
    borderColor: {
      default: null,
      [breakpoints.sm]: colors.border,
    },
    borderRadius: {
      default: null,
      [breakpoints.sm]: radius.xxl,
    },
    borderStyle: {
      default: null,
      [breakpoints.sm]: "solid",
    },
    borderWidth: {
      default: null,
      [breakpoints.sm]: 1,
    },
    "::before": {
      display: "none",
    },
  },
})

export const Sheet: typeof SheetPrimitive.Root = SheetPrimitive.Root

export const SheetPortal: typeof SheetPrimitive.Portal = SheetPrimitive.Portal

export function SheetTrigger(props: SheetPrimitive.Trigger.Props): React.ReactElement {
  return (
    <SheetPrimitive.Trigger
      {...(props.render === undefined && { "data-slot": "sheet-trigger" })}
      {...props}
    />
  )
}

export function SheetClose(props: SheetPrimitive.Close.Props): React.ReactElement {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

export function SheetBackdrop({
  className,
  sx,
  ...props
}: SheetPrimitive.Backdrop.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(backdrop.base, backdrop.fade, sx)

  return (
    <SheetPrimitive.Backdrop
      className={cn(styleProps.className, className)}
      data-slot="sheet-backdrop"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SheetViewport({
  className,
  side,
  variant = "default",
  sx,
  ...props
}: SheetPrimitive.Viewport.Props & {
  side?: SheetSide
  variant?: SheetVariant
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(
    styles.viewport,
    side && viewportSideStyles[side],
    variant === "inset" && viewportVariantStyles.inset,
    sx,
  )

  return (
    <SheetPrimitive.Viewport
      className={cn(styleProps.className, className)}
      data-slot="sheet-viewport"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SheetPopup({
  className,
  children,
  showCloseButton = true,
  showBackdrop = true,
  side = "right",
  variant = "default",
  closeProps,
  portalProps,
  sx,
  ...props
}: SheetPrimitive.Popup.Props & {
  showCloseButton?: boolean
  showBackdrop?: boolean
  side?: SheetSide
  variant?: SheetVariant
  closeProps?: SheetPrimitive.Close.Props
  portalProps?: SheetPrimitive.Portal.Props
  sx?: Sx
}): React.ReactElement {
  const scope = `sheet-${useId()}`
  const styleProps = stylex.props(
    styles.popup,
    popupSideStyles[side],
    variant === "inset" && popupVariantStyles.inset,
    sx,
  )

  return (
    <SheetPortal {...portalProps}>
      {showBackdrop ? <SheetBackdrop /> : null}
      <SheetViewport side={side} variant={variant}>
        <SheetPrimitive.Popup
          className={cn(styleProps.className, className)}
          data-slot="sheet-popup"
          data-variant={variant}
          style={styleProps.style}
          {...props}
        >
          <HotkeysProvider exclusive scope={scope}>
            {children}
          </HotkeysProvider>
          {showCloseButton && (
            <SheetPrimitive.Close
              aria-label="Close"
              render={<Button size="icon" sx={styles.closeButton} variant="ghost" />}
              {...closeProps}
            >
              <Close />
            </SheetPrimitive.Close>
          )}
        </SheetPrimitive.Popup>
      </SheetViewport>
    </SheetPortal>
  )
}

export function SheetHeader({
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
    "data-slot": "sheet-header",
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  })
}

export function SheetFooter({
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
    "data-slot": "sheet-footer",
    "data-variant": variant,
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  })
}

export function SheetTitle({
  className,
  sx,
  ...props
}: SheetPrimitive.Title.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.title, sx)

  return (
    <SheetPrimitive.Title
      className={cn(styleProps.className, className)}
      data-slot="sheet-title"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SheetDescription({
  className,
  sx,
  ...props
}: SheetPrimitive.Description.Props & {
  sx?: Sx
}): React.ReactElement {
  const styleProps = stylex.props(styles.description, sx)

  return (
    <SheetPrimitive.Description
      className={cn(styleProps.className, className)}
      data-slot="sheet-description"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SheetPanel({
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
    "data-slot": "sheet-panel",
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

export { SheetPrimitive, SheetBackdrop as SheetOverlay, SheetPopup as SheetContent }
