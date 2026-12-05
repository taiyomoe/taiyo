import * as stylex from "@stylexjs/stylex"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { useSidebar } from "@taiyomoe/ui/components/ui/sidebar"
import { breakpoints, colors, consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { useEffect, useRef } from "react"
import type { Session } from "@/lib/session"
import { layout } from "@/components/layout/layout.stylex"
import { AppNavbarBrand } from "@/components/shell/app-navbar-brand"
import { AppNavbarSearch } from "@/components/shell/app-navbar-search"
import { authLink } from "@/features/auth/lib/auth-link"
import { NotificationBell } from "@/features/notifications/components/notification-bell"
import { useCurrentHref } from "@/hooks/use-current-href"
import { createLazyComponent } from "@/lib/lazy-component"
import { m } from "@/paraglide/messages"

const FILL_DISTANCE = 160
// The server renders the menu, and hydration keeps that markup until its code arrives.
const UserMenu = createLazyComponent(
  async () => (await import("@/components/shell/user-menu")).UserMenu,
)
const styles = stylex.create({
  menuPlaceholder: {
    borderRadius: "50%",
    backgroundColor: colors.well,
    height: { default: "2.75rem", [breakpoints.sm]: "2.5rem" },
    width: { default: "2.75rem", [breakpoints.sm]: "2.5rem" },
  },
  header: {
    insetInline: 0,
    alignItems: "center",
    display: "flex",
    position: "fixed",
    zIndex: 30,
    height: "var(--navbar-height)",
    paddingTop: "env(safe-area-inset-top, 0px)",
    top: 0,
  },
  surface: {
    inset: 0,
    display: "flex",
    pointerEvents: "none",
    position: "absolute",
    zIndex: -1,
  },
  pane: {
    backgroundColor: `color-mix(in srgb, ${colors.background} 72%, transparent)`,
    borderBottomColor: colors.sidebarBorder,
    borderBottomStyle: "solid",
    borderBottomWidth: 1,
  },
  // Over a cover, the bar starts clear and fills in as the page scrolls (see `AppNavbar`).
  paneOverlay: {
    opacity: 0,
  },
  sidePane: {
    flexShrink: 0,
    transitionDuration: {
      default: motion.slide,
      [consts.reducedMotion]: "0s",
    },
    transitionProperty: "width",
    transitionTimingFunction: motion.easeOut,
    width: 0,
  },
  sidePaneOpen: {
    width: {
      default: 0,
      [breakpoints.md]: "var(--sidebar-width)",
    },
  },
  instant: {
    transitionDuration: "0s",
  },
  mainPane: {
    backdropFilter: "blur(16px) saturate(180%)",
    flexGrow: 1,
  },
  actions: {
    flex: "1",
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
    justifyContent: "flex-end",
    paddingInlineEnd: layout.gutter,
    paddingInlineStart: "1rem",
    minWidth: 0,
  },
})

export function AppNavbar({
  user,
  overlay = false,
}: {
  user: Session["user"] | null
  overlay?: boolean
}) {
  const surface = useRef<HTMLDivElement>(null)
  const paneStyles = [styles.pane, overlay && styles.paneOverlay]
  const { open, instant } = useSidebar()

  useEffect(() => {
    const element = surface.current

    if (!overlay || element === null) {
      return undefined
    }

    // Written on each pane, on every scroll event: a custom property set on the header would
    // restyle everything inside it (the search, the bell, the menu) each time. Not on the surface
    // around them either: a parent below full opacity would leave the blur nothing to blur.
    const panes = [...element.children].filter((pane) => pane instanceof HTMLElement)
    const update = () => {
      const fill = String(Math.min(window.scrollY / FILL_DISTANCE, 1))

      for (const pane of panes) {
        pane.style.opacity = fill
      }
    }

    update()
    window.addEventListener("scroll", update, { passive: true })

    return () => {
      window.removeEventListener("scroll", update)

      for (const pane of panes) {
        pane.style.removeProperty("opacity")
      }
    }
  }, [overlay])

  return (
    <header sx={styles.header}>
      <div aria-hidden ref={surface} sx={styles.surface}>
        <div
          sx={[paneStyles, styles.sidePane, open && styles.sidePaneOpen, instant && styles.instant]}
        />
        <div sx={[paneStyles, styles.mainPane]} />
      </div>
      <AppNavbarBrand />
      <div sx={styles.actions}>
        <AppNavbarSearch />
        {user === null ? (
          <SignInButton />
        ) : (
          <>
            <NotificationBell viewerId={user.id} />
            <UserMenu fallback={<span aria-hidden sx={styles.menuPlaceholder} />} user={user} />
          </>
        )}
      </div>
    </header>
  )
}

function SignInButton() {
  const href = useCurrentHref()

  return <Button render={<Link {...authLink("/auth/sign-in", href)} />}>{m.auth_sign_in()}</Button>
}
