import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import * as stylex from "@stylexjs/stylex"
import * as React from "react"
import type { CSSVariables, Sx } from "../../styles/sx"
import { breakpoints, colors, consts, motion, radius, shadows } from "../../styles/tokens.stylex"
import { cn } from "../../utils/cn"

export type TabsVariant = "default" | "underline"

const TabsListContext = React.createContext<TabsVariant>("default")
const styles = stylex.create({
  root: {
    gap: "0.5rem",
    display: "flex",
    flexDirection: {
      '[data-orientation="vertical"]': "row",
      default: "column",
    },
  },
  list: {
    alignItems: "center",
    color: colors.mutedForeground,
    columnGap: "0.125rem",
    display: "flex",
    flexDirection: {
      '[data-orientation="vertical"]': "column",
      default: null,
    },
    justifyContent: "safe center",
    position: "relative",
    zIndex: 0,
    width: "fit-content",
  },
  listDefault: {
    padding: "0.25rem",
    borderRadius: {
      '[data-orientation="vertical"]': radius.xl,
      default: radius.full,
    },
    backgroundColor: colors.well,
    boxShadow: shadows.sunken,
    color: `color-mix(in srgb, ${colors.mutedForeground} 72%, transparent)`,
  },
  listUnderline: {
    paddingBlock: {
      '[data-orientation="horizontal"]': "0.25rem",
      default: null,
    },
    paddingInline: {
      '[data-orientation="vertical"]': "0.25rem",
      default: null,
    },
  },
  // The indicator slides to the tab that was picked on the ease-in-out curve: it moves while it
  // stays on screen. Picked from the keyboard (`data-instant`), it jumps there: a selection made
  // that way is repeated key after key, and an animation would trail behind each press.
  indicator: {
    position: "absolute",
    transitionDuration: {
      "[data-instant]": "0s",
      default: motion.slide,
      [consts.reducedMotion]: "0s",
    },
    transitionTimingFunction: motion.easeInOut,
    translate: "var(--active-tab-left) calc(-1 * var(--active-tab-bottom))",
    bottom: 0,
    left: 0,
  },
  // The pill keeps animating its width: scaling it would stretch its rounded ends and its shadow,
  // and it moves once per click.
  indicatorDefault: {
    borderRadius: {
      '[data-orientation="vertical"]': `calc(${radius.xl} - 0.25rem)`,
      default: radius.full,
    },
    backgroundColor: colors.wellRaised,
    boxShadow: shadows.raised,
    transitionProperty: "width, translate",
    zIndex: -1,
    height: "var(--active-tab-height)",
    width: "var(--active-tab-width)",
  },
  // The underline is a 1px bar scaled to the tab's length from its start, so it slides and
  // resizes on the compositor alone (`scale` and `translate`, no layout).
  indicatorUnderline: {
    backgroundColor: colors.primary,
    scale: {
      '[data-orientation="vertical"]': "1 var(--active-tab-scale-y)",
      default: "var(--active-tab-scale-x) 1",
    },
    transformOrigin: "left bottom",
    transitionProperty: "scale, translate",
    translate: {
      '[data-orientation="horizontal"]':
        "var(--active-tab-left) calc(1px - var(--active-tab-bottom))",
      '[data-orientation="vertical"]':
        "calc(var(--active-tab-left) - 1px) calc(-1 * var(--active-tab-bottom))",
      default: "var(--active-tab-left) calc(-1 * var(--active-tab-bottom))",
    },
    zIndex: 10,
    height: {
      '[data-orientation="vertical"]': "1px",
      default: "2px",
    },
    width: {
      '[data-orientation="vertical"]': "2px",
      default: "1px",
    },
  },
  tab: {
    "--taiyo-icon-size": { default: "1.125rem", [breakpoints.sm]: "1rem" },
    borderColor: "transparent",
    borderRadius: {
      '[data-orientation="vertical"]': `calc(${radius.xl} - 0.25rem)`,
      default: radius.full,
    },
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.375rem",
    paddingInline: "calc(0.75rem - 1px)",
    alignItems: "center",
    color: {
      "[data-active]": colors.foreground,
      default: null,
      ":hover": { default: null, [consts.hover]: colors.mutedForeground },
    },
    cursor: "pointer",
    display: "flex",
    flexGrow: 1,
    flexShrink: 0,
    fontSize: {
      default: "1rem",
      [breakpoints.sm]: "0.875rem",
    },
    fontWeight: 500,
    justifyContent: {
      '[data-orientation="vertical"]': "flex-start",
      default: "center",
    },
    opacity: {
      "[data-disabled]": 0.64,
      default: null,
    },
    outlineColor: colors.ring,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    pointerEvents: {
      "[data-disabled]": "none",
      default: null,
    },
    position: "relative",
    transitionProperty: "color, background-color, box-shadow",
    whiteSpace: "nowrap",
    height: {
      default: "2.25rem",
      [breakpoints.sm]: "2rem",
    },
    width: {
      '[data-orientation="vertical"]': "100%",
      default: null,
    },
  },
  tabUnderline: {
    backgroundColor: {
      default: null,
      ":hover": { default: null, [consts.hover]: colors.accent },
    },
  },
  panel: {
    flex: "1",
    outlineStyle: "none",
  },
})

export function Tabs({
  className,
  sx,
  ...props
}: TabsPrimitive.Root.Props & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.root, sx)

  return (
    <TabsPrimitive.Root
      className={cn(styleProps.className, className)}
      data-slot="tabs"
      style={styleProps.style}
      {...props}
    />
  )
}

export function TabsList({
  variant = "default",
  className,
  children,
  sx,
  onKeyDown,
  onPointerDown,
  ...props
}: TabsPrimitive.List.Props & {
  variant?: TabsVariant
  sx?: Sx
}): React.ReactElement {
  // Whether the last selection came from the keyboard, so the indicator jumps instead of sliding.
  const [keyboard, setKeyboard] = React.useState(false)
  const styleProps = stylex.props(
    styles.list,
    variant === "default" ? styles.listDefault : styles.listUnderline,
    sx,
  )
  const indicatorProps = stylex.props(
    styles.indicator,
    variant === "underline" ? styles.indicatorUnderline : styles.indicatorDefault,
  )

  return (
    <TabsListContext value={variant}>
      <TabsPrimitive.List
        className={cn(styleProps.className, className)}
        data-slot="tabs-list"
        style={styleProps.style}
        onKeyDown={(event) => {
          setKeyboard(true)
          onKeyDown?.(event)
        }}
        onPointerDown={(event) => {
          setKeyboard(false)
          onPointerDown?.(event)
        }}
        {...props}
      >
        {children}
        <TabsPrimitive.Indicator
          className={indicatorProps.className}
          data-instant={keyboard ? "" : undefined}
          data-slot="tab-indicator"
          style={(state): CSSVariables => ({
            ...indicatorProps.style,
            "--active-tab-scale-x": state.activeTabSize?.width ?? 0,
            "--active-tab-scale-y": state.activeTabSize?.height ?? 0,
          })}
        />
      </TabsPrimitive.List>
    </TabsListContext>
  )
}

export function TabsTab({
  className,
  sx,
  ...props
}: TabsPrimitive.Tab.Props & { sx?: Sx }): React.ReactElement {
  const variant = React.useContext(TabsListContext)
  const styleProps = stylex.props(styles.tab, variant === "underline" && styles.tabUnderline, sx)

  return (
    <TabsPrimitive.Tab
      className={cn(styleProps.className, className)}
      data-slot="tabs-tab"
      style={styleProps.style}
      {...props}
    />
  )
}

export function TabsPanel({
  className,
  sx,
  ...props
}: TabsPrimitive.Panel.Props & { sx?: Sx }): React.ReactElement {
  const styleProps = stylex.props(styles.panel, sx)

  return (
    <TabsPrimitive.Panel
      className={cn(styleProps.className, className)}
      data-slot="tabs-content"
      style={styleProps.style}
      {...props}
    />
  )
}

export { TabsPrimitive, TabsTab as TabsTrigger, TabsPanel as TabsContent }
