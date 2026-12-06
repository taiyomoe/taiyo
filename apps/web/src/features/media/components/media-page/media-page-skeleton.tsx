import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { ChapterListSkeleton } from "@/features/chapters/components/chapter-list"
import { CoverSkeleton } from "@/features/media/components/cover"
import { mediaPageStyles } from "@/features/media/components/media-page/media-page-styles"
import { mediaSidebarStyles } from "@/features/media/components/media-sidebar/media-sidebar-styles"
import { CHAPTERS_PER_PAGE } from "@/features/media/lib/media-page"
import { ScoreCardSkeleton } from "@/features/ratings/components/score-card"

const styles = stylex.create({
  root: {
    width: "100%",
  },
  actionsSlot: {
    gridColumnEnd: "actions",
    gridColumnStart: "actions",
    gridRowEnd: "actions",
    gridRowStart: "actions",
  },
  // The sidebar's buttons are `lg`, which is shorter from `sm` up.
  button: {
    borderRadius: radius.full,
    height: { default: "2.5rem", [breakpoints.sm]: "2.25rem" },
  },
  // A line of the 0.75rem alternative titles, which only show from `sm` up.
  eyebrow: {
    display: { default: "none", [breakpoints.sm]: "flex" },
    fontSize: "0.75rem",
    width: "min(16rem, 50%)",
  },
  // One line of the title, in its type (`mediaPageStyles.title`).
  title: {
    width: "min(32rem, 85%)",
  },
  badges: {
    height: "1.5rem",
    width: "min(18rem, 60%)",
  },
  tabs: {
    gap: "1.5rem",
    display: "flex",
    flexDirection: "column",
    gridColumnEnd: "tabs",
    gridColumnStart: "tabs",
    gridRowEnd: "tabs",
    gridRowStart: "tabs",
    minWidth: 0,
  },
  tabList: {
    height: "2.25rem",
    width: "min(36rem, 100%)",
  },
  toolbar: {
    borderRadius: radius.full,
    height: "2.5rem",
  },
})

export function MediaPageSkeleton() {
  return (
    <div aria-hidden sx={styles.root}>
      <div sx={mediaPageStyles.layout}>
        <aside sx={mediaPageStyles.aside}>
          <div sx={mediaPageStyles.coverSlot}>
            <CoverSkeleton sx={mediaPageStyles.cover} />
          </div>
          {/* One placeholder per action the sidebar renders (read, library, score, add to list,
              edit). On a phone the actions sit above the tabs, so a shorter stack here would
              drop the whole page once the content arrives. */}
          <div sx={[mediaSidebarStyles.actions, styles.actionsSlot]}>
            <Skeleton sx={styles.button} />
            <Skeleton sx={styles.button} />
            <ScoreCardSkeleton />
            <Skeleton sx={styles.button} />
            <Skeleton sx={styles.button} />
          </div>
        </aside>
        <div sx={mediaPageStyles.main}>
          <div sx={mediaPageStyles.header}>
            <Skeleton sx={styles.eyebrow} text />
            <Skeleton sx={[mediaPageStyles.title, styles.title]} text />
            <Skeleton sx={styles.badges} />
          </div>
          <div sx={styles.tabs}>
            <Skeleton sx={styles.tabList} />
            <Skeleton sx={styles.toolbar} />
            <ChapterListSkeleton count={CHAPTERS_PER_PAGE} toggles />
          </div>
        </div>
      </div>
    </div>
  )
}
