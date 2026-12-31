import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, text } from "@taiyomoe/ui/styles/tokens.stylex"
import { pageFrame } from "@/components/layout/page-frame"
import { featuredStyles } from "@/features/home/components/featured/featured-styles"
import { CoverSkeleton } from "@/features/media/components/cover"

// The lines take the type of the slide's details (`FeaturedSlideDetails`): the title, the authors
// and the synopsis, whose lines touch like a paragraph's, with the details' own gaps between them.
const styles = stylex.create({
  skeletonLines: {
    gap: { default: "0.375rem", [breakpoints.md]: "0.75rem" },
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    maxWidth: "36rem",
  },
  skeletonTitle: {
    fontSize: { default: text.xl, [breakpoints.md]: "2.5rem" },
    lineHeight: 1.2,
    width: "70%",
  },
  skeletonAuthors: {
    fontSize: { default: "0.875rem", [breakpoints.md]: text.base },
    width: "40%",
  },
  skeletonSynopsis: {
    fontSize: { default: "0.875rem", [breakpoints.md]: text.lg },
    lineHeight: 1.6,
  },
  skeletonLineShort: {
    width: "60%",
  },
})

export function FeaturedSlideSkeleton() {
  return (
    <div aria-hidden sx={featuredStyles.slide}>
      <div sx={featuredStyles.backdrop}>
        <div sx={featuredStyles.shade} />
      </div>
      <div sx={[pageFrame.frame, featuredStyles.content]}>
        <CoverSkeleton sx={featuredStyles.cover} />
        <div sx={styles.skeletonLines}>
          <Skeleton sx={styles.skeletonTitle} text />
          <Skeleton sx={styles.skeletonAuthors} text />
          <div sx={styles.skeletonSynopsis}>
            <Skeleton text />
            <Skeleton text />
            <Skeleton sx={styles.skeletonLineShort} text />
          </div>
        </div>
      </div>
    </div>
  )
}
