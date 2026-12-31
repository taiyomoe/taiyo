import * as stylex from "@stylexjs/stylex"
import { Spinner } from "@taiyomoe/ui/components/ui/spinner"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"
import { useMatches } from "@tanstack/react-router"
import { use } from "react"
import { PageSkeleton } from "@/components/layout/page-body-skeleton"
import { AppShell, useInAppShell } from "@/components/shell/app-shell"
import { PaletteContext } from "@/features/command-palette/lib/palette-context"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  root: {
    padding: "2rem",
    gap: "0.75rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    justifyContent: "center",
    minHeight: "12rem",
  },
})

/**
 * The pending state of a route that has no skeleton of its own. Every signed-in page renders its
 * own `AppShell`, and this replaces the whole page: a bare spinner here took the sidebar and the
 * navbar off screen until the page came back. So it keeps the frame: inside a shell (the
 * dashboard's outlet) it only fills the content area, and on a page behind sign-in it brings the
 * shell itself. The spinner is left for the landing, auth and legal pages, which have no shell,
 * and for the root route itself: while it is pending its providers (the command palette the
 * shell's search reads) aren't mounted yet, so a shell there would throw.
 */
export function DefaultPendingComponent() {
  const inShell = useInAppShell()
  const providersMounted = use(PaletteContext) !== null
  const signedInPage = useMatches({
    select: (matches) => matches.some(({ routeId }) => routeId === "/_authed"),
  })

  if (inShell) {
    return <PageSkeleton />
  }

  if (signedInPage && providersMounted) {
    return (
      <AppShell>
        <PageSkeleton />
      </AppShell>
    )
  }

  return (
    <div sx={styles.root}>
      <Spinner />
      <span>{m.loading()}</span>
    </div>
  )
}
