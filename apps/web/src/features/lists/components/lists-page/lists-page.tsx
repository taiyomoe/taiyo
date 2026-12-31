import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Plus } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, font } from "@taiyomoe/ui/styles/tokens.stylex"
import { getRouteApi, Link } from "@tanstack/react-router"
import { Suspense } from "react"
import { pageFrame } from "@/components/layout/page-frame"
import { AppShell } from "@/components/shell/app-shell"
import {
  MyListsSection,
  MyListsSkeleton,
} from "@/features/lists/components/lists-page/my-lists-section"
import {
  TopListsSection,
  TopListsSkeleton,
} from "@/features/lists/components/lists-page/top-lists-section"
import { useSession } from "@/lib/session"
import { m } from "@/paraglide/messages"

const routeApi = getRouteApi("/_authed/lists/")
const styles = stylex.create({
  page: {
    gap: "2.5rem",
    paddingBlock: "2rem",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    gap: "1.25rem",
    alignItems: "flex-end",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  intro: {
    gap: "0.5rem",
    display: "flex",
    flexDirection: "column",
  },
  heading: {
    margin: 0,
    fontFamily: sceneFont.display,
    fontSize: { default: "1.75rem", [breakpoints.md]: "2.25rem" },
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
  },
  subtitle: {
    margin: 0,
    color: colors.mutedForeground,
  },
})

export function ListsPage() {
  const { user } = useSession()
  const { page } = routeApi.useLoaderDeps()

  return (
    <ListsPageFrame>
      <Suspense fallback={<MyListsSkeleton />}>
        <MyListsSection username={user.username} />
      </Suspense>
      <Suspense fallback={<TopListsSkeleton />}>
        <TopListsSection page={page} />
      </Suspense>
    </ListsPageFrame>
  )
}

/** The route's pending state: the page's frame around its own skeletons, so the lists fill in. */
export function ListsPagePending() {
  return (
    <ListsPageFrame>
      <MyListsSkeleton />
      <TopListsSkeleton />
    </ListsPageFrame>
  )
}

function ListsPageFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <div sx={[pageFrame.frame, styles.page]}>
        <div sx={styles.header}>
          <div sx={styles.intro}>
            <h1 sx={styles.heading}>{m.lists_title()}</h1>
            <p sx={styles.subtitle}>{m.lists_subtitle()}</p>
          </div>
          <Button render={<Link to="/lists/new" />}>
            <Plus />
            {m.lists_new()}
          </Button>
        </div>
        {children}
      </div>
    </AppShell>
  )
}
