import * as stylex from "@stylexjs/stylex"
import { Menu } from "@taiyomoe/ui/components/icons"
import { TaiyoLogoLockup } from "@taiyomoe/ui/components/logos/taiyo-logo-lockup"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { useSidebar } from "@taiyomoe/ui/components/ui/sidebar"
import { sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { layout } from "@/components/layout/layout.stylex"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  brand: {
    alignItems: "center",
    display: "flex",
    flexShrink: 0,
    // Beside the sidebar, the logo lines up with its items, which start after the safe-area inset.
    paddingInlineEnd: { default: layout.gutter, [breakpoints.md]: "1.5rem" },
    paddingInlineStart: {
      default: layout.gutter,
      [breakpoints.md]: "calc(1.5rem + env(safe-area-inset-left, 0px))",
    },
    transitionDuration: {
      default: motion.slide,
      [consts.reducedMotion]: "0s",
    },
    transitionProperty: "width",
    transitionTimingFunction: motion.easeOut,
    width: {
      default: "auto",
      [breakpoints.md]: "var(--sidebar-width)",
    },
  },
  brandCollapsed: {
    width: {
      default: "auto",
      [breakpoints.md]: "calc(12.5rem + env(safe-area-inset-left, 0px))",
    },
  },
  instant: {
    transitionDuration: "0s",
  },
  toggleSlot: {
    overflow: "hidden",
    display: "flex",
    flexShrink: 0,
    opacity: 1,
    transitionDuration: {
      default: motion.slide,
      [consts.reducedMotion]: "0s",
    },
    transitionProperty: "width, margin, opacity",
    transitionTimingFunction: motion.easeOut,
    marginLeft: "-0.5rem",
    marginRight: "0.5rem",
    width: "2.25rem",
  },
  toggleSlotHidden: {
    opacity: {
      default: 1,
      [breakpoints.md]: 0,
    },
    marginLeft: {
      default: "-0.5rem",
      [breakpoints.md]: 0,
    },
    marginRight: {
      default: "0.5rem",
      [breakpoints.md]: 0,
    },
    width: {
      default: "2.25rem",
      [breakpoints.md]: 0,
    },
  },
  toggle: {
    color: colors.mutedForeground,
    flexShrink: 0,
    height: "2.25rem",
    width: "2.25rem",
  },
  toggleIcon: {
    height: "1.25rem",
    width: "1.25rem",
  },
  home: {
    borderRadius: "0.5rem",
    color: colors.foreground,
    outlineColor: colors.ring,
    outlineOffset: 4,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    textDecorationLine: "none",
  },
  lockup: {
    gap: "0.625rem",
    fontFamily: sceneFont.display,
    fontSize: "1.25rem",
    fontWeight: 700,
    letterSpacing: "-0.02em",
  },
})

export function AppNavbarBrand() {
  const { isMobile, open, instant, toggleSidebar } = useSidebar()
  const toggleHidden = open && !isMobile

  return (
    <div sx={[styles.brand, !open && styles.brandCollapsed, instant && styles.instant]}>
      <div
        inert={toggleHidden}
        sx={[styles.toggleSlot, toggleHidden && styles.toggleSlotHidden, instant && styles.instant]}
      >
        <Button
          aria-label={m.shell_toggle_sidebar()}
          onClick={toggleSidebar}
          size="icon-lg"
          sx={styles.toggle}
          variant="ghost"
        >
          <Menu {...stylex.props(styles.toggleIcon)} />
        </Button>
      </div>
      <Link to="/" {...stylex.props(styles.home)}>
        <TaiyoLogoLockup sx={styles.lockup} />
      </Link>
    </div>
  )
}
