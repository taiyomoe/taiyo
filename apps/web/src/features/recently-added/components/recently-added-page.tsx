import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { ArrowLeft } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, font } from "@taiyomoe/ui/styles/tokens.stylex"
import { getRouteApi, Link } from "@tanstack/react-router"
import { Suspense } from "react"
import { pageFrame } from "@/components/layout/page-frame"
import { AppShell } from "@/components/shell/app-shell"
import { ResultListSkeleton } from "@/features/advanced-search/components/results/result-list"
import { SEARCH_PER_PAGE } from "@/features/advanced-search/lib/advanced-search"
import { RecentlyAddedPageContent } from "@/features/recently-added/components/recently-added-page-content"
import { m } from "@/paraglide/messages"

const routeApi = getRouteApi("/_authed/recently-added")
const styles = stylex.create({
  page: {
    gap: "1.5rem",
    paddingBlock: "2rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  header: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
  },
  back: {
    color: colors.mutedForeground,
    marginInlineStart: { default: "-0.75rem", [breakpoints.sm]: "-0.6875rem" },
  },
  heading: {
    margin: 0,
    color: colors.foreground,
    fontFamily: sceneFont.display,
    fontSize: { default: "1.75rem", [breakpoints.md]: "2.25rem" },
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
  },
})

export function RecentlyAddedPage() {
  const { page } = routeApi.useLoaderDeps()

  return (
    <RecentlyAddedPageFrame>
      <Suspense fallback={<RecentlyAddedSkeleton />}>
        <RecentlyAddedPageContent page={page} />
      </Suspense>
    </RecentlyAddedPageFrame>
  )
}

/** The route's pending state: the page's frame around its own skeleton, so the list fills in. */
export function RecentlyAddedPagePending() {
  return (
    <RecentlyAddedPageFrame>
      <RecentlyAddedSkeleton />
    </RecentlyAddedPageFrame>
  )
}

function RecentlyAddedPageFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <div sx={[pageFrame.frame, styles.page]}>
        <div sx={styles.header}>
          <Button
            aria-label={m.recently_added_back()}
            render={<Link to="/" />}
            size="icon-xl"
            sx={styles.back}
            variant="ghost"
          >
            <ArrowLeft />
          </Button>
          <h1 sx={styles.heading}>{m.shell_nav_recently_added()}</h1>
        </div>
        {children}
      </div>
    </AppShell>
  )
}

function RecentlyAddedSkeleton() {
  return <ResultListSkeleton count={SEARCH_PER_PAGE} view="cards" />
}
