import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, colors, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { SearchHit } from "@/features/advanced-search/hooks/use-search-results"
import { Pill } from "@/components/badges/pill"
import { ResultStats } from "@/features/advanced-search/components/results/result-stats"
import { ResultSynopsis } from "@/features/advanced-search/components/results/result-synopsis"
import { ResultTags } from "@/features/advanced-search/components/results/result-tags"
import { ResultTitle } from "@/features/advanced-search/components/results/result-title"
import { Cover, CoverSkeleton } from "@/features/media/components/cover"
import { MEDIA_STATUS_BADGES, MEDIA_STATUS_LABELS } from "@/features/media/lib/media-labels"
import { m } from "@/paraglide/messages"

const PADDING = "0.625rem"
const styles = stylex.create({
  card: {
    padding: PADDING,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderStyle: "solid",
    borderWidth: 1,
    gap: { default: "0.875rem", [breakpoints.md]: "1rem" },
    backgroundClip: "padding-box",
    backgroundColor: colors.card,
    boxShadow: shadows.raised,
    display: "grid",
    gridTemplateColumns: {
      default: "5.5rem minmax(0, 1fr)",
      [breakpoints.sm]: "8.5rem minmax(0, 1fr)",
    },
    minWidth: 0,
  },
  coverLink: {
    borderRadius: `calc(${radius.xl} - ${PADDING} - 1px)`,
    alignSelf: "start",
    display: "block",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
  },
  cover: {
    borderRadius: `calc(${radius.xl} - ${PADDING} - 1px)`,
    width: "100%",
  },
  body: {
    gap: "0.5rem",
    paddingBlock: "0.125rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    paddingRight: "0.25rem",
  },
  title: {
    fontSize: "1.0625rem",
  },
  meta: {
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  // Placeholders take the box of what they stand for: text lines one line-height tall in the type
  // they stand for (the title, the stats and every line of the clamped synopsis), the status pill
  // and the tag row at their own heights, so a loaded result keeps its height.
  skeletonStats: {
    fontSize: "0.8125rem",
  },
  skeletonPill: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: "1.25rem",
    width: "4.5rem",
  },
  skeletonTags: {
    borderRadius: radius.full,
    height: "1.375rem",
    width: "min(16rem, 70%)",
  },
  skeletonSynopsis: {
    fontSize: "0.9375rem",
    lineHeight: 1.6,
  },
})

export function ResultCard({ hit }: { hit: SearchHit }) {
  return (
    <article sx={styles.card}>
      <Link
        aria-label={hit.mainTitle?.title ?? m.media_untitled()}
        params={{ mediaId: hit.id }}
        tabIndex={-1}
        to="/media/$mediaId"
        {...stylex.props(styles.coverLink)}
      >
        <Cover src={hit.coverUrl} sx={styles.cover} />
      </Link>
      <div sx={styles.body}>
        <ResultTitle hit={hit} sx={styles.title} />
        <div sx={styles.meta}>
          <ResultStats hit={hit} />
          <Pill size="sm" variant={MEDIA_STATUS_BADGES[hit.status]}>
            {MEDIA_STATUS_LABELS[hit.status]()}
          </Pill>
        </div>
        <ResultTags hit={hit} />
        <ResultSynopsis hit={hit} lines={6} />
      </div>
    </article>
  )
}

export function ResultCardSkeleton() {
  return (
    <div aria-hidden sx={styles.card}>
      <CoverSkeleton sx={styles.cover} />
      <div sx={styles.body}>
        <Skeleton style={{ width: "70%" }} sx={styles.title} text />
        <div sx={styles.meta}>
          <Skeleton style={{ width: "6rem" }} sx={styles.skeletonStats} text />
          <Skeleton sx={styles.skeletonPill} />
        </div>
        <Skeleton sx={styles.skeletonTags} />
        <div sx={styles.skeletonSynopsis}>
          {["100%", "96%", "99%", "92%", "98%", "45%"].map((width) => (
            <Skeleton key={width} style={{ width }} text />
          ))}
        </div>
      </div>
    </div>
  )
}
