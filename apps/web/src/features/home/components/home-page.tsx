import * as stylex from "@stylexjs/stylex"
import { CatchBoundary } from "@tanstack/react-router"
import { Suspense } from "react"
import { pageFrame } from "@/components/layout/page-frame"
import { AppShell } from "@/components/shell/app-shell"
import {
  FeaturedCarousel,
  FeaturedCarouselSkeleton,
} from "@/features/home/components/featured/featured-carousel"
import { LatestUpdates } from "@/features/home/components/latest-updates/latest-updates"
import { RecentlyAdded } from "@/features/home/components/recently-added/recently-added"

const styles = stylex.create({
  page: {
    gap: "3rem",
    paddingBlock: "2rem",
    display: "flex",
    flexDirection: "column",
  },
  // The banner sits under the overlaid navbar and pads the page below it. Without it the first
  // section would start under the navbar, so a banner that failed still keeps the navbar's height.
  navbarSpacer: {
    height: "var(--navbar-height)",
  },
})

function FeaturedError() {
  return <div aria-hidden sx={styles.navbarSpacer} />
}

export function HomePage() {
  return (
    <AppShell overlayNavbar>
      <CatchBoundary errorComponent={FeaturedError} getResetKey={() => "featured"}>
        <Suspense fallback={<FeaturedCarouselSkeleton />}>
          <FeaturedCarousel />
        </Suspense>
      </CatchBoundary>
      <div sx={[pageFrame.frame, styles.page]}>
        <LatestUpdates />
        <RecentlyAdded />
      </div>
    </AppShell>
  )
}
