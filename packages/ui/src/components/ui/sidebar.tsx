import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import * as stylex from "@stylexjs/stylex"
import { useHotkey } from "@tanstack/react-hotkeys"
import * as React from "react"
import { clamp } from "remeda"
import type { CSSVariables, Sx } from "../../styles/sx"
import { useMediaQuery } from "../../hooks/use-media-query"
import { a11y } from "../../styles/recipes"
import { breakpoints, colors, consts, motion, radius, shadows } from "../../styles/tokens.stylex"
import { cn } from "../../utils/cn"
import { PanelLeft } from "../icons"
import { Button } from "./button"
import { Input } from "./input"
import { ScrollArea } from "./scroll-area"
import { Separator } from "./separator"
import { Sheet, SheetDescription, SheetHeader, SheetPopup, SheetTitle } from "./sheet"
import { Skeleton } from "./skeleton"
import { Tooltip, TooltipPopup, TooltipTrigger } from "./tooltip"

const SIDEBAR_STATE_COOKIE = "sidebar_state"
const SIDEBAR_WIDTH_COOKIE = "sidebar_width"
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const SIDEBAR_WIDTH = 256
const SIDEBAR_WIDTH_MOBILE = "18rem"
const SIDEBAR_WIDTH_ICON = "3rem"

export type SidebarSide = "left" | "right"

export type SidebarVariant = "sidebar" | "floating" | "inset"

export type SidebarCollapsible = "offcanvas" | "icon" | "none"

export type SidebarMenuButtonSize = "default" | "sm" | "lg"

export type SidebarMenuButtonVariant = "default" | "outline"

const SidebarLayoutContext = React.createContext<{
  collapsible: SidebarCollapsible
  side: SidebarSide
  variant: SidebarVariant
}>({
  collapsible: "offcanvas",
  side: "left",
  variant: "sidebar",
})

function useIconCollapsed(): boolean {
  const { collapsible } = React.useContext(SidebarLayoutContext)
  const context = React.useContext(SidebarContext)

  return collapsible === "icon" && context?.state === "collapsed"
}

const styles = stylex.create({
  wrapper: {
    display: "flex",
    minHeight: "100svh",
    width: "100%",
  },
  staticSidebar: {
    backgroundColor: colors.sidebar,
    color: colors.sidebarForeground,
    display: "flex",
    flexDirection: "column",
    height: "100svh",
    width: "var(--sidebar-width)",
  },
  mobileSheet: {
    padding: 0,
    backgroundColor: colors.sidebar,
    color: colors.sidebarForeground,
    width: "var(--sidebar-width)",
  },
  mobileInner: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    width: "100%",
  },
  root: {
    color: colors.sidebarForeground,
    display: {
      default: "none",
      [breakpoints.md]: "block",
    },
  },
  gap: {
    backgroundColor: "transparent",
    position: "relative",
    transitionDuration: {
      default: motion.slide,
      [consts.reducedMotion]: "0s",
    },
    transitionProperty: "width",
    transitionTimingFunction: motion.easeOut,
    width: "var(--sidebar-width)",
  },
  gapRight: {
    rotate: "180deg",
  },
  gapOffcanvas: {
    width: 0,
  },
  gapIcon: {
    width: "var(--sidebar-width-icon)",
  },
  gapIconFloating: {
    width: "calc(var(--sidebar-width-icon) + 1rem)",
  },
  container: {
    insetBlock: 0,
    display: {
      default: "none",
      [breakpoints.md]: "flex",
    },
    position: "fixed",
    transitionDuration: {
      default: motion.slide,
      [consts.reducedMotion]: "0s",
    },
    transitionProperty: "translate, width",
    transitionTimingFunction: motion.easeOut,
    zIndex: 10,
    height: "100svh",
    width: "var(--sidebar-width)",
  },
  containerLeft: { left: 0 },
  containerRight: { right: 0 },
  containerLeftOffcanvas: { translate: "-100%" },
  containerRightOffcanvas: { translate: "100%" },
  instant: {
    transitionDuration: "0s",
  },
  containerFloating: {
    padding: "0.5rem",
  },
  containerFloatingIcon: {
    width: "calc(var(--sidebar-width-icon) + 1rem + 2px)",
  },
  containerIcon: {
    width: "var(--sidebar-width-icon)",
  },
  containerBorderLeft: {
    borderLeftColor: colors.sidebarBorder,
    borderLeftStyle: "solid",
    borderLeftWidth: 1,
  },
  containerBorderRight: {
    borderRightColor: colors.sidebarBorder,
    borderRightStyle: "solid",
    borderRightWidth: 1,
  },
  // With `viewport-fit=cover`, a phone held sideways puts the notch over the screen's edge: the
  // sidebar's surface runs under it while its items keep clear of it.
  innerLeft: {
    paddingLeft: "env(safe-area-inset-left, 0px)",
  },
  innerRight: {
    paddingRight: "env(safe-area-inset-right, 0px)",
  },
  inner: {
    backgroundColor: colors.sidebar,
    display: "flex",
    flexDirection: "column",
    height: "100%",
    width: "100%",
  },
  innerFloating: {
    borderColor: colors.sidebarBorder,
    borderRadius: radius.lg,
    borderStyle: "solid",
    borderWidth: 1,
    boxShadow: shadows.raised,
  },
  trigger: {
    "--taiyo-icon-size": "1.125rem",
    height: "1.75rem",
    width: "1.75rem",
  },
  rail: {
    insetBlock: 0,
    display: {
      default: "none",
      [breakpoints.sm]: "flex",
    },
    position: "absolute",
    translate: "-50%",
    zIndex: 20,
    width: "1rem",
    "::after": {
      insetBlock: 0,
      // Hover reveals (the rail line, the resize handle) only where hovering is possible; a tap
      // would leave them showing.
      backgroundColor: {
        default: null,
        ":hover": { default: null, [consts.hover]: colors.sidebarBorder },
      },
      content: '""',
      position: "absolute",
      left: "50%",
      width: "2px",
    },
  },
  railLeft: {
    cursor: "w-resize",
    right: "-1rem",
  },
  railRight: {
    cursor: "e-resize",
    left: 0,
  },
  resizeHandle: {
    insetBlock: 0,
    position: "absolute",
    touchAction: "none",
    zIndex: 20,
    width: "0.5rem",
    "::after": {
      insetBlock: 0,
      backgroundColor: `color-mix(in srgb, ${colors.sidebarForeground} 32%, transparent)`,
      content: '""',
      opacity: {
        default: 0,
        ":focus-visible": 1,
        ":hover": { default: null, [consts.hover]: 1 },
      },
      position: "absolute",
      transitionDelay: {
        default: "0s",
        ":hover": "120ms",
      },
      transitionDuration: motion.hover,
      transitionProperty: "opacity",
      left: "calc(50% - 1px)",
      width: "2px",
    },
  },
  resizeHandleLeft: { right: "-0.25rem" },
  resizeHandleRight: { left: "-0.25rem" },
  resizeHandleActive: {
    "::after": {
      opacity: 1,
      transitionDelay: "0s",
    },
  },
  railLeftCollapsed: { cursor: "e-resize" },
  railRightCollapsed: { cursor: "w-resize" },
  railOffcanvas: {
    backgroundColor: {
      default: null,
      ":hover": { default: null, [consts.hover]: colors.sidebar },
    },
    translate: 0,
    "::after": {
      left: "100%",
    },
  },
  railLeftOffcanvas: { right: "-0.5rem" },
  railRightOffcanvas: { left: "-0.5rem" },
  inset: {
    flex: "1",
    backgroundColor: colors.background,
    display: "flex",
    flexDirection: "column",
    position: "relative",
    width: "100%",
  },
  insetFloating: {
    margin: {
      default: null,
      [breakpoints.md]: "0.5rem",
    },
    borderRadius: {
      default: null,
      [breakpoints.md]: radius.xl,
    },
    boxShadow: {
      default: null,
      [breakpoints.md]: shadows.raised,
    },
    marginLeft: {
      default: null,
      [breakpoints.md]: 0,
    },
  },
  insetFloatingCollapsed: {
    marginLeft: {
      default: null,
      [breakpoints.md]: "0.5rem",
    },
  },
  stack: {
    padding: "0.5rem",
    gap: "0.5rem",
    display: "flex",
    flexDirection: "column",
  },
  separator: {
    backgroundColor: colors.sidebarBorder,
    width: "auto",
  },
  content: {
    gap: "0.5rem",
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  contentIcon: {
    overflow: "hidden",
  },
  scrollArea: {
    flex: "1",
    minHeight: 0,
  },
  group: {
    padding: "0.5rem",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    minWidth: 0,
    width: "100%",
  },
  groupLabel: {
    "--taiyo-icon-size": "1rem",
    borderRadius: radius.lg,
    paddingInline: "0.5rem",
    alignItems: "center",
    color: colors.sidebarForeground,
    display: "flex",
    flexShrink: 0,
    fontSize: "0.75rem",
    fontWeight: 500,
    lineHeight: "1rem",
    outlineColor: colors.sidebarRing,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    transitionDuration: "200ms",
    transitionProperty: "margin, opacity",
    transitionTimingFunction: motion.easeOut,
    height: "2rem",
  },
  groupLabelIcon: {
    opacity: 0,
    marginTop: "-2rem",
  },
  hidden: {
    display: "none",
  },
  groupContent: {
    fontSize: "0.875rem",
    lineHeight: "1.25rem",
    width: "100%",
  },
  menu: {
    gap: "0.25rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    width: "100%",
  },
  menuItem: {
    position: "relative",
  },
  menuButton: {
    "--taiyo-icon-size": "1rem",
    padding: "0.5rem",
    borderRadius: radius.lg,
    gap: "0.5rem",
    overflow: "hidden",
    alignItems: "center",
    backgroundColor: {
      '[data-active="true"]': colors.sidebarAccent,
      '[data-state="open"]': colors.sidebarAccent,
      default: null,
      // `:active` answers a tap; `:hover` is kept to devices that hover, where it can't stick.
      ":hover": { default: null, [consts.hover]: colors.sidebarAccent },
      ":active": colors.sidebarAccent,
    },
    color: {
      '[data-active="true"]': colors.sidebarAccentForeground,
      default: null,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccentForeground },
      ":active": colors.sidebarAccentForeground,
    },
    display: "flex",
    fontWeight: {
      '[data-active="true"]': 500,
      default: null,
    },
    opacity: {
      '[aria-disabled="true"]': 0.5,
      default: null,
      ":disabled": 0.5,
    },
    outlineColor: colors.sidebarRing,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    pointerEvents: {
      '[aria-disabled="true"]': "none",
      default: null,
      ":disabled": "none",
    },
    textAlign: "left",
    transitionProperty: "width, height, padding",
    width: "100%",
  },
  menuButtonOutline: {
    backgroundColor: {
      default: colors.background,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccent },
    },
    boxShadow: {
      default: `0 0 0 1px ${colors.sidebarBorder}`,
      ":hover": { default: null, [consts.hover]: `0 0 0 1px ${colors.sidebarAccent}` },
    },
  },
  menuButtonDefaultSize: {
    fontSize: "0.875rem",
    lineHeight: "1.25rem",
    height: "2rem",
  },
  menuButtonSm: {
    fontSize: "0.75rem",
    lineHeight: "1rem",
    height: "1.75rem",
  },
  menuButtonLg: {
    fontSize: "0.875rem",
    lineHeight: "1.25rem",
    height: "3rem",
  },
  menuButtonIcon: {
    padding: "0.5rem",
    height: "2rem",
    width: "2rem",
  },
  menuButtonIconLg: {
    padding: 0,
  },
  menuBadge: {
    borderRadius: radius.lg,
    paddingInline: "0.25rem",
    alignItems: "center",
    color: colors.sidebarForeground,
    display: "flex",
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 500,
    justifyContent: "center",
    lineHeight: "1rem",
    pointerEvents: "none",
    position: "absolute",
    userSelect: "none",
    height: "1.25rem",
    minWidth: "1.25rem",
    right: "0.25rem",
  },
  menuSkeleton: {
    borderRadius: radius.lg,
    gap: "0.5rem",
    paddingInline: "0.5rem",
    alignItems: "center",
    display: "flex",
    height: "2rem",
  },
  menuSkeletonIcon: {
    borderRadius: radius.lg,
    height: "1rem",
    width: "1rem",
  },
  // A line of the default menu button's label: its type comes from `menuButtonDefaultSize`.
  menuSkeletonText: {
    flex: "1",
    maxWidth: "var(--skeleton-width)",
  },
  menuSub: {
    gap: "0.25rem",
    marginInline: "0.875rem",
    paddingBlock: "0.125rem",
    paddingInline: "0.625rem",
    display: "flex",
    flexDirection: "column",
    translate: "1px",
    borderLeftColor: colors.sidebarBorder,
    borderLeftStyle: "solid",
    borderLeftWidth: 1,
    minWidth: 0,
  },
  menuSubItem: {
    position: "relative",
  },
  menuSubButton: {
    "--taiyo-icon-size": "1rem",
    borderRadius: radius.lg,
    gap: "0.5rem",
    overflow: "hidden",
    paddingInline: "0.5rem",
    alignItems: "center",
    backgroundColor: {
      '[data-active="true"]': colors.sidebarAccent,
      default: null,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccent },
      ":active": colors.sidebarAccent,
    },
    color: {
      '[data-active="true"]': colors.sidebarAccentForeground,
      default: colors.sidebarForeground,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccentForeground },
      ":active": colors.sidebarAccentForeground,
    },
    display: "flex",
    opacity: {
      '[aria-disabled="true"]': 0.5,
      default: null,
      ":disabled": 0.5,
    },
    outlineColor: colors.sidebarRing,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    pointerEvents: {
      '[aria-disabled="true"]': "none",
      default: null,
      ":disabled": "none",
    },
    translate: "-1px",
    height: {
      default: "2rem",
      [breakpoints.sm]: "1.75rem",
    },
    minWidth: 0,
  },
  menuSubButtonSm: {
    fontSize: "0.75rem",
    lineHeight: "1rem",
  },
  menuSubButtonMd: {
    fontSize: "0.875rem",
    lineHeight: "1.25rem",
  },
  input: {
    backgroundColor: colors.background,
    boxShadow: "none",
    height: "2rem",
    width: "100%",
  },
  groupAction: {
    "--taiyo-icon-size": "1rem",
    padding: 0,
    borderRadius: radius.lg,
    alignItems: "center",
    aspectRatio: "1",
    backgroundColor: {
      default: null,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccent },
    },
    color: {
      default: colors.sidebarForeground,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccentForeground },
    },
    display: "flex",
    justifyContent: "center",
    outlineColor: colors.sidebarRing,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    position: "absolute",
    transitionProperty: "transform",
    right: "0.75rem",
    top: "0.875rem",
    width: "1.25rem",
    "::after": {
      inset: "-0.5rem",
      content: {
        default: '""',
        [breakpoints.md]: "none",
      },
      position: "absolute",
    },
  },
  menuAction: {
    "--taiyo-icon-size": "1rem",
    padding: 0,
    borderRadius: radius.lg,
    alignItems: "center",
    aspectRatio: "1",
    backgroundColor: {
      default: null,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccent },
    },
    color: {
      default: colors.sidebarForeground,
      ":hover": { default: null, [consts.hover]: colors.sidebarAccentForeground },
    },
    display: "flex",
    justifyContent: "center",
    outlineColor: colors.sidebarRing,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    position: "absolute",
    transitionProperty: "transform",
    right: "0.25rem",
    width: "1.25rem",
    "::after": {
      inset: "-0.5rem",
      content: {
        default: '""',
        [breakpoints.md]: "none",
      },
      position: "absolute",
    },
  },
  menuActionOnHover: {
    // Hidden until its item is hovered (structural.css) only where hovering is possible. Keyed on
    // the width before, a touch tablet as wide as a laptop hid it with no way to reveal it.
    opacity: {
      '[data-state="open"]': 1,
      default: null,
      [consts.hover]: 0,
    },
  },
})
const MENU_BUTTON_SIZE_STYLE = {
  default: styles.menuButtonDefaultSize,
  lg: styles.menuButtonLg,
  sm: styles.menuButtonSm,
} as const

export type SidebarContextProps = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean) => void
  width: number
  setWidth: (width: number) => void
  resizing: boolean
  setResizing: (resizing: boolean) => void
  /** Whether the sidebar and what follows its width skip their transition: while resizing, and
   * after a Mod+B toggle. */
  instant: boolean
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
}

export const SidebarContext: React.Context<SidebarContextProps | null> =
  React.createContext<SidebarContextProps | null>(null)

export function useSidebar(): SidebarContextProps {
  const context = React.useContext(SidebarContext)

  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.")
  }

  return context
}

function persistCookie(name: string, value: string): void {
  if (typeof cookieStore === "undefined") {
    return
  }

  void cookieStore.set({
    expires: Date.now() + SIDEBAR_COOKIE_MAX_AGE * 1000,
    name,
    path: "/",
    value,
  })
}

export function readSidebarCookies(cookies: Record<string, string | undefined>): {
  defaultOpen?: boolean | undefined
  defaultWidth?: number | undefined
} {
  const state = cookies[SIDEBAR_STATE_COOKIE]
  const width = Number(cookies[SIDEBAR_WIDTH_COOKIE])

  return {
    defaultOpen: state === undefined ? undefined : state === "true",
    defaultWidth: width > 0 ? width : undefined,
  }
}

export function SidebarProvider({
  defaultOpen = true,
  defaultWidth = SIDEBAR_WIDTH,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  sx,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean | undefined
  defaultWidth?: number | undefined
  open?: boolean
  onOpenChange?: (open: boolean) => void
  sx?: Sx
}): React.ReactElement {
  const isMobile = useMediaQuery(breakpoints.maxMd)
  const [openMobile, setOpenMobile] = React.useState(false)
  const [_open, _setOpen] = React.useState(defaultOpen)
  const [width, setWidth] = React.useState(defaultWidth)
  const [resizing, setResizing] = React.useState(false)
  // Mod+B is pressed by people who live on the keyboard, often several times in a row: it opens
  // and closes at once. A click, which happens far less often, keeps the slide that shows where
  // the sidebar went.
  const [keyboardToggle, setKeyboardToggle] = React.useState(false)
  const open = openProp ?? _open
  const setOpenState = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value

      if (setOpenProp) {
        setOpenProp(openState)
      } else {
        _setOpen(openState)
      }

      persistCookie(SIDEBAR_STATE_COOKIE, String(openState))
    },
    [setOpenProp, open],
  )
  const setOpen = React.useCallback(
    (value: boolean) => {
      setKeyboardToggle(false)
      setOpenState(value)
    },
    [setOpenState],
  )
  const persistedWidth = React.useRef(defaultWidth)

  React.useEffect(() => {
    if (!resizing && width !== persistedWidth.current) {
      persistedWidth.current = width
      persistCookie(SIDEBAR_WIDTH_COOKIE, String(Math.round(width)))
    }
  }, [resizing, width])
  const toggle = React.useCallback(
    (fromKeyboard: boolean) => {
      if (isMobile) {
        setOpenMobile((value) => !value)
      } else {
        setKeyboardToggle(fromKeyboard)
        setOpenState((value) => !value)
      }
    },
    [isMobile, setOpenState],
  )
  const toggleSidebar = React.useCallback(() => {
    toggle(false)
  }, [toggle])
  const toggleFromKeyboard = React.useCallback(() => {
    toggle(true)
  }, [toggle])

  useHotkey("Mod+B", toggleFromKeyboard, {
    requireReset: true,
    preventDefault: "always",
    meta: { name: "Toggle the sidebar" },
  })

  const state = open ? "expanded" : "collapsed"
  const instant = resizing || keyboardToggle
  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      instant,
      isMobile,
      open,
      openMobile,
      resizing,
      setOpen,
      setOpenMobile,
      setResizing,
      setWidth,
      state,
      toggleSidebar,
      width,
    }),
    [state, open, setOpen, isMobile, openMobile, toggleSidebar, width, resizing, instant],
  )
  const styleProps = stylex.props(styles.wrapper, sx)
  const wrapperStyle: CSSVariables = {
    // The safe-area inset is added, not taken from the width: the items keep the width the
    // reader chose, and the inset (0 except beside a notch) is padding in front of them.
    "--sidebar-width": `calc(${width}px + env(safe-area-inset-left, 0px))`,
    "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
    ...styleProps.style,
    ...style,
  }

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        className={cn(styleProps.className, className)}
        data-resizing={resizing ? "" : undefined}
        data-slot="sidebar-wrapper"
        style={wrapperStyle}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  )
}

export function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  children,
  sx,
  ...props
}: React.ComponentProps<"div"> & {
  side?: SidebarSide
  variant?: SidebarVariant
  collapsible?: SidebarCollapsible
  sx?: Sx
}): React.ReactElement {
  const { isMobile, state, openMobile, setOpenMobile, instant } = useSidebar()
  const layoutValue = React.useMemo(
    () => ({ collapsible, side, variant }),
    [collapsible, side, variant],
  )
  const collapsed = state === "collapsed"
  const isOffcanvas = collapsed && collapsible === "offcanvas"
  const isIcon = collapsed && collapsible === "icon"
  const floats = variant === "floating" || variant === "inset"
  const staticProps = stylex.props(styles.staticSidebar, sx)
  const rootProps = stylex.props(styles.root)
  const gapProps = stylex.props(
    styles.gap,
    side === "right" && styles.gapRight,
    isIcon && (floats ? styles.gapIconFloating : styles.gapIcon),
    isOffcanvas && styles.gapOffcanvas,
    instant && styles.instant,
  )
  const containerProps = stylex.props(
    styles.container,
    side === "left" ? styles.containerLeft : styles.containerRight,
    isOffcanvas &&
      (side === "left" ? styles.containerLeftOffcanvas : styles.containerRightOffcanvas),
    floats && styles.containerFloating,
    floats && isIcon && styles.containerFloatingIcon,
    !floats && isIcon && styles.containerIcon,
    !floats && (side === "left" ? styles.containerBorderRight : styles.containerBorderLeft),
    instant && styles.instant,
    sx,
  )
  const innerProps = stylex.props(
    styles.inner,
    side === "left" ? styles.innerLeft : styles.innerRight,
    variant === "floating" && styles.innerFloating,
  )
  const mobileInnerProps = stylex.props(styles.mobileInner)
  const mobileSheetStyle: CSSVariables = { "--sidebar-width": SIDEBAR_WIDTH_MOBILE }

  if (collapsible === "none") {
    return (
      <SidebarLayoutContext value={layoutValue}>
        <div
          className={cn(staticProps.className, className)}
          data-slot="sidebar"
          style={staticProps.style}
          {...props}
        >
          {children}
        </div>
      </SidebarLayoutContext>
    )
  }

  if (isMobile) {
    return (
      <SidebarLayoutContext value={layoutValue}>
        <Sheet onOpenChange={setOpenMobile} open={openMobile} {...props}>
          <SheetPopup
            data-mobile="true"
            data-sidebar="sidebar"
            data-slot="sidebar"
            side={side}
            style={mobileSheetStyle}
            sx={styles.mobileSheet}
          >
            <SheetHeader sx={a11y.srOnly}>
              <SheetTitle>Sidebar</SheetTitle>
              <SheetDescription>Displays the mobile sidebar.</SheetDescription>
            </SheetHeader>
            <div className={mobileInnerProps.className} style={mobileInnerProps.style}>
              {children}
            </div>
          </SheetPopup>
        </Sheet>
      </SidebarLayoutContext>
    )
  }

  return (
    <SidebarLayoutContext value={layoutValue}>
      <div
        className={rootProps.className}
        data-collapsible={collapsed ? collapsible : ""}
        data-side={side}
        data-slot="sidebar"
        data-state={state}
        data-variant={variant}
        style={rootProps.style}
      >
        <div className={gapProps.className} data-slot="sidebar-gap" style={gapProps.style} />
        <div
          className={cn(containerProps.className, className)}
          data-slot="sidebar-container"
          style={containerProps.style}
          {...props}
        >
          <div
            className={innerProps.className}
            data-sidebar="sidebar"
            data-slot="sidebar-inner"
            style={innerProps.style}
          >
            {children}
          </div>
        </div>
      </div>
    </SidebarLayoutContext>
  )
}

export function SidebarTrigger({
  className,
  onClick,
  sx,
  ...props
}: React.ComponentProps<typeof Button> & { sx?: Sx }): React.ReactElement {
  const { toggleSidebar } = useSidebar()
  const srOnlyProps = stylex.props(a11y.srOnly)

  return (
    <Button
      className={className}
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event)
        toggleSidebar()
      }}
      size="icon"
      sx={[styles.trigger, sx]}
      variant="ghost"
      {...props}
    >
      <PanelLeft />
      <span className={srOnlyProps.className} style={srOnlyProps.style}>
        Toggle Sidebar
      </span>
    </Button>
  )
}

export function SidebarRail({
  className,
  sx,
  ...props
}: React.ComponentProps<"button"> & { sx?: Sx }): React.ReactElement {
  const { toggleSidebar, state } = useSidebar()
  const { collapsible, side } = React.useContext(SidebarLayoutContext)
  const collapsed = state === "collapsed"
  const isOffcanvas = collapsed && collapsible === "offcanvas"
  const styleProps = stylex.props(
    styles.rail,
    side === "left" ? styles.railLeft : styles.railRight,
    collapsed && (side === "left" ? styles.railLeftCollapsed : styles.railRightCollapsed),
    isOffcanvas && styles.railOffcanvas,
    isOffcanvas && (side === "left" ? styles.railLeftOffcanvas : styles.railRightOffcanvas),
    sx,
  )

  return (
    <button
      aria-label="Toggle Sidebar"
      className={cn(styleProps.className, className)}
      data-sidebar="rail"
      data-slot="sidebar-rail"
      onClick={toggleSidebar}
      style={styleProps.style}
      tabIndex={-1}
      title="Toggle Sidebar"
      type="button"
      {...props}
    />
  )
}

function resizeCursor(width: number, minWidth: number, maxWidth: number): string {
  if (width <= minWidth) {
    return "e-resize"
  }

  if (width >= maxWidth) {
    return "w-resize"
  }

  return "col-resize"
}

export function SidebarResizeHandle({
  minWidth = 208,
  maxWidth = 384,
  collapseOffset = 64,
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & {
  minWidth?: number
  maxWidth?: number
  collapseOffset?: number
  sx?: Sx
}): React.ReactElement | null {
  const { isMobile, width, setWidth, setOpen, resizing, setResizing } = useSidebar()
  const { side } = React.useContext(SidebarLayoutContext)
  const drag = React.useRef<{ startX: number; startWidth: number } | null>(null)
  const bounds = { max: maxWidth, min: minWidth }
  const cursor = resizeCursor(width, minWidth, maxWidth)

  React.useEffect(() => {
    if (!resizing) {
      return undefined
    }

    const root = document.documentElement
    const previous = { cursor: root.style.cursor, userSelect: root.style.userSelect }

    root.style.cursor = cursor
    root.style.userSelect = "none"

    return () => {
      root.style.cursor = previous.cursor
      root.style.userSelect = previous.userSelect
    }
  }, [resizing, cursor])

  if (isMobile) {
    return null
  }

  const endDrag = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    drag.current = null
    setResizing(false)
  }
  const styleProps = stylex.props(
    styles.resizeHandle,
    side === "left" ? styles.resizeHandleLeft : styles.resizeHandleRight,
    resizing && styles.resizeHandleActive,
    sx,
  )

  return (
    <div
      aria-label="Resize sidebar"
      aria-orientation="vertical"
      aria-valuemax={maxWidth}
      aria-valuemin={minWidth}
      aria-valuenow={Math.round(width)}
      className={cn(styleProps.className, className)}
      data-sidebar="resize-handle"
      data-slot="sidebar-resize-handle"
      onKeyDown={(event) => {
        const step = event.shiftKey ? 64 : 16
        const grow = side === "left" ? "ArrowRight" : "ArrowLeft"
        const shrink = side === "left" ? "ArrowLeft" : "ArrowRight"

        if (event.key === grow || event.key === shrink) {
          event.preventDefault()
          setWidth(clamp(width + (event.key === grow ? step : -step), bounds))
        }
      }}
      onLostPointerCapture={endDrag}
      onPointerCancel={endDrag}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return
        }

        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { startWidth: width, startX: event.clientX }
        setResizing(true)
      }}
      onPointerMove={(event) => {
        const current = drag.current

        if (!current) {
          return
        }

        const delta = event.clientX - current.startX
        const next = current.startWidth + (side === "left" ? delta : -delta)

        if (next < minWidth - collapseOffset) {
          endDrag(event)
          setOpen(false)
          window.setTimeout(() => {
            setWidth(current.startWidth)
          }, Number.parseFloat(motion.slide))

          return
        }

        setWidth(clamp(next, bounds))
      }}
      onPointerUp={endDrag}
      role="separator"
      style={{ ...styleProps.style, cursor }}
      tabIndex={0}
      {...props}
    />
  )
}

export function SidebarInset({
  className,
  sx,
  ...props
}: React.ComponentProps<"main"> & { sx?: Sx }): React.ReactElement {
  const { variant } = React.useContext(SidebarLayoutContext)
  const context = React.useContext(SidebarContext)
  const isInset = variant === "inset"
  const styleProps = stylex.props(
    styles.inset,
    isInset && styles.insetFloating,
    isInset && context?.state === "collapsed" && styles.insetFloatingCollapsed,
    sx,
  )

  return (
    <main
      className={cn(styleProps.className, className)}
      data-slot="sidebar-inset"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarInput({
  className,
  sx,
  ...props
}: React.ComponentProps<typeof Input> & { sx?: Sx }): React.ReactElement {
  return (
    <Input
      className={className}
      data-sidebar="input"
      data-slot="sidebar-input"
      sx={[styles.input, sx]}
      {...props}
    />
  )
}

export function SidebarHeader({
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.stack, sx)

  return (
    <div
      className={cn(styleProps.className, className)}
      data-sidebar="header"
      data-slot="sidebar-header"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarFooter({
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.stack, sx)

  return (
    <div
      className={cn(styleProps.className, className)}
      data-sidebar="footer"
      data-slot="sidebar-footer"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarSeparator({
  className,
  sx,
  ...props
}: React.ComponentProps<typeof Separator> & { sx?: Sx }): React.ReactElement {
  return (
    <Separator
      className={className}
      data-sidebar="separator"
      data-slot="sidebar-separator"
      sx={[styles.separator, sx]}
      {...props}
    />
  )
}

export function SidebarContent({
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & { sx?: Sx }): React.ReactElement {
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(styles.content, iconCollapsed && styles.contentIcon, sx)

  return (
    <ScrollArea fill horizontal={false} scrollFade sx={styles.scrollArea}>
      <div
        className={cn(styleProps.className, className)}
        data-sidebar="content"
        data-slot="sidebar-content"
        style={styleProps.style}
        {...props}
      />
    </ScrollArea>
  )
}

export function SidebarGroup({
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.group, sx)

  return (
    <div
      className={cn(styleProps.className, className)}
      data-sidebar="group"
      data-slot="sidebar-group"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarGroupLabel({
  className,
  render,
  sx,
  ...props
}: useRender.ComponentProps<"div"> & { sx?: Sx }): React.ReactElement {
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(styles.groupLabel, iconCollapsed && styles.groupLabelIcon, sx)
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-sidebar": "group-label",
    "data-slot": "sidebar-group-label",
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "div",
    props: mergeProps(defaultProps, props),
    render,
  })
}

export function SidebarGroupAction({
  className,
  render,
  sx,
  ...props
}: useRender.ComponentProps<"button"> & { sx?: Sx }): React.ReactElement {
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(styles.groupAction, iconCollapsed && styles.hidden, sx)
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-sidebar": "group-action",
    "data-slot": "sidebar-group-action",
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "button",
    props: mergeProps(defaultProps, props),
    render,
  })
}

export function SidebarGroupContent({
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.groupContent, sx)

  return (
    <div
      className={cn(styleProps.className, className)}
      data-sidebar="group-content"
      data-slot="sidebar-group-content"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarMenu({
  className,
  sx,
  ...props
}: React.ComponentProps<"ul"> & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.menu, sx)

  return (
    <ul
      className={cn(styleProps.className, className)}
      data-sidebar="menu"
      data-slot="sidebar-menu"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarMenuItem({
  className,
  sx,
  ...props
}: React.ComponentProps<"li"> & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.menuItem, sx)

  return (
    <li
      className={cn(styleProps.className, className)}
      data-sidebar="menu-item"
      data-slot="sidebar-menu-item"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarMenuButton({
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  render,
  sx,
  ...props
}: useRender.ComponentProps<"button"> & {
  isActive?: boolean
  tooltip?: string | React.ComponentProps<typeof TooltipPopup>
  size?: SidebarMenuButtonSize
  variant?: SidebarMenuButtonVariant
  sx?: Sx
}): React.ReactElement {
  const { isMobile, state } = useSidebar()
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(
    styles.menuButton,
    MENU_BUTTON_SIZE_STYLE[size],
    variant === "outline" && styles.menuButtonOutline,
    iconCollapsed && styles.menuButtonIcon,
    iconCollapsed && size === "lg" && styles.menuButtonIconLg,
    sx,
  )
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-active": isActive,
    "data-sidebar": "menu-button",
    "data-size": size,
    "data-slot": "sidebar-menu-button",
    style: styleProps.style,
  }
  const buttonProps = mergeProps<"button">(defaultProps, props)
  const buttonElement = useRender({
    defaultTagName: "button",
    props: buttonProps,
    render,
  })

  if (tooltip === undefined || tooltip === "") {
    return buttonElement
  }

  const tooltipProps = typeof tooltip === "string" ? { children: tooltip } : tooltip

  return (
    <Tooltip>
      <TooltipTrigger render={buttonElement} />
      <TooltipPopup
        align="center"
        hidden={state !== "collapsed" || isMobile}
        side="right"
        {...tooltipProps}
      />
    </Tooltip>
  )
}

export function SidebarMenuAction({
  className,
  showOnHover = false,
  render,
  sx,
  ...props
}: useRender.ComponentProps<"button"> & {
  showOnHover?: boolean
  sx?: Sx
}): React.ReactElement {
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(
    styles.menuAction,
    showOnHover && styles.menuActionOnHover,
    iconCollapsed && styles.hidden,
    sx,
  )
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-sidebar": "menu-action",
    "data-slot": "sidebar-menu-action",
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(defaultProps, props),
    render,
  })
}

export function SidebarMenuBadge({
  className,
  sx,
  ...props
}: React.ComponentProps<"div"> & { sx?: Sx }): React.ReactElement {
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(styles.menuBadge, iconCollapsed && styles.hidden, sx)

  return (
    <div
      className={cn(styleProps.className, className)}
      data-sidebar="menu-badge"
      data-slot="sidebar-menu-badge"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarMenuSkeleton({
  className,
  showIcon = false,
  sx,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean
  sx?: Sx
}): React.ReactElement {
  // Width between 50 and 90%, derived deterministically from this instance's id.
  // Math.random() during render is impure -- the React Compiler may recompute it,
  // and it produces a server/client hydration mismatch.
  const id = React.useId()
  const width = React.useMemo(() => {
    let hash = 0

    for (const char of id) {
      hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0
    }

    return `${(Math.abs(hash) % 41) + 50}%`
  }, [id])
  const styleProps = stylex.props(styles.menuSkeleton, sx)
  const textStyle: CSSVariables = { "--skeleton-width": width }

  return (
    <div
      className={cn(styleProps.className, className)}
      data-sidebar="menu-skeleton"
      data-slot="sidebar-menu-skeleton"
      style={styleProps.style}
      {...props}
    >
      {showIcon && <Skeleton data-sidebar="menu-skeleton-icon" sx={styles.menuSkeletonIcon} />}
      <Skeleton
        data-sidebar="menu-skeleton-text"
        style={textStyle}
        sx={[styles.menuButtonDefaultSize, styles.menuSkeletonText]}
        text
      />
    </div>
  )
}

export function SidebarMenuSub({
  className,
  sx,
  ...props
}: React.ComponentProps<"ul"> & { sx?: Sx }): React.ReactElement {
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(styles.menuSub, iconCollapsed && styles.hidden, sx)

  return (
    <ul
      className={cn(styleProps.className, className)}
      data-sidebar="menu-sub"
      data-slot="sidebar-menu-sub"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarMenuSubItem({
  className,
  sx,
  ...props
}: React.ComponentProps<"li"> & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.menuSubItem, sx)

  return (
    <li
      className={cn(styleProps.className, className)}
      data-sidebar="menu-sub-item"
      data-slot="sidebar-menu-sub-item"
      style={styleProps.style}
      {...props}
    />
  )
}

export function SidebarMenuSubButton({
  size = "md",
  isActive = false,
  className,
  render,
  sx,
  ...props
}: useRender.ComponentProps<"a"> & {
  size?: "sm" | "md"
  isActive?: boolean
  sx?: Sx
}): React.ReactElement {
  const iconCollapsed = useIconCollapsed()
  const styleProps = stylex.props(
    styles.menuSubButton,
    size === "sm" ? styles.menuSubButtonSm : styles.menuSubButtonMd,
    iconCollapsed && styles.hidden,
    sx,
  )
  const defaultProps = {
    className: cn(styleProps.className, className),
    "data-active": isActive,
    "data-sidebar": "menu-sub-button",
    "data-size": size,
    "data-slot": "sidebar-menu-sub-button",
    style: styleProps.style,
  }

  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(defaultProps, props),
    render,
  })
}
