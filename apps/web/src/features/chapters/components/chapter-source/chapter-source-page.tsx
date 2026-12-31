import * as stylex from "@stylexjs/stylex"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"
import { getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import { AppShell } from "@/components/shell/app-shell"
import { ChapterSource } from "@/features/chapters/components/chapter-source/chapter-source"
import { ChapterSourceSkeleton } from "@/features/chapters/components/chapter-source/chapter-source-skeleton"

const routeApi = getRouteApi("/_authed/chapters/$chapterId/source")
const styles = stylex.create({
  root: {
    paddingBlock: { default: "2rem", [breakpoints.md]: "4rem" },
    paddingInline: "1rem",
    display: "flex",
    justifyContent: "center",
  },
})

export function ChapterSourcePage() {
  const { chapterId } = routeApi.useParams()

  return (
    <AppShell>
      <div sx={styles.root}>
        <Suspense fallback={<ChapterSourceSkeleton />}>
          <ChapterSource chapterId={chapterId} />
        </Suspense>
      </div>
    </AppShell>
  )
}

/** The route's pending state: the page's own skeleton, in the same shell and frame. */
export function ChapterSourcePagePending() {
  return (
    <AppShell>
      <div sx={styles.root}>
        <ChapterSourceSkeleton />
      </div>
    </AppShell>
  )
}
