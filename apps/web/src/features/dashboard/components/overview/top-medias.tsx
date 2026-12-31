import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, font, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { DashboardOverview } from "@/features/dashboard/api/overview"
import { SkeletonText } from "@/features/catalog/components/shared/catalog-skeletons"
import { CardNote } from "@/features/dashboard/components/overview/card-note"
import { formatCompact, formatNumber } from "@/features/dashboard/lib/format"
import { Cover } from "@/features/media/components/cover"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  list: {
    margin: 0,
    padding: 0,
    gap: "0.875rem",
    listStyle: "none",
    display: "flex",
    flexDirection: "column",
  },
  row: {
    gap: "1rem",
    alignItems: "center",
    display: "grid",
    gridTemplateColumns: "1rem 2rem minmax(0, 1fr) auto",
  },
  rank: {
    color: colors.mutedForeground,
    fontFamily: font.mono,
    fontSize: "0.8125rem",
    textAlign: "center",
  },
  cover: {
    borderRadius: radius.sm,
    width: "2rem",
  },
  main: {
    gap: "0.5rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  title: {
    overflow: "hidden",
    color: {
      default: colors.foreground,
      ":hover": `color-mix(in srgb, ${colors.foreground} 72%, ${colors.background})`,
    },
    fontSize: "0.9375rem",
    fontWeight: 600,
    textDecorationLine: "none",
    textOverflow: "ellipsis",
    transitionDuration: motion.hover,
    transitionProperty: "color",
    whiteSpace: "nowrap",
  },
  track: {
    borderRadius: radius.full,
    overflow: "hidden",
    backgroundColor: colors.well,
    height: "0.375rem",
  },
  fill: {
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    height: "100%",
  },
  value: {
    fontFamily: font.mono,
    fontSize: "0.875rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
    textAlign: "end",
    minWidth: "3rem",
  },
  coverSkeleton: {
    borderRadius: radius.sm,
    aspectRatio: "2 / 3",
    width: "2rem",
  },
  valueSkeleton: {
    display: "flex",
    justifyContent: "flex-end",
  },
})

export function TopMedias({ overview: { topMedias } }: { overview: DashboardOverview }) {
  const max = Math.max(1, ...topMedias.map(({ reads }) => reads))

  if (topMedias.length === 0) {
    return <CardNote>{m.dashboard_empty_reads()}</CardNote>
  }

  return (
    <ol sx={styles.list}>
      {topMedias.map((media, index) => (
        <li key={media.id} sx={styles.row}>
          <span sx={styles.rank}>{index + 1}</span>
          <Cover src={media.coverUrl} sx={styles.cover} />
          <div sx={styles.main}>
            <Link
              params={{ mediaId: media.id }}
              to="/media/$mediaId"
              {...stylex.props(styles.title)}
            >
              {media.title ?? m.media_untitled()}
            </Link>
            <div
              aria-label={m.dashboard_top_media_reads({ reads: formatNumber(media.reads) })}
              role="img"
              sx={styles.track}
            >
              <div style={{ width: `${(media.reads / max) * 100}%` }} sx={styles.fill} />
            </div>
          </div>
          <span sx={styles.value}>{formatCompact(media.reads)}</span>
        </li>
      ))}
    </ol>
  )
}

// The overview ranks at most eight titles, and a busy period fills every place.
const MAX_MEDIAS = 8

/** The ranking while it loads: full-length, with each row the height of a real one. */
export function TopMediasSkeleton() {
  return (
    <ol aria-busy sx={styles.list}>
      {Array.from({ length: MAX_MEDIAS }, (_, index) => (
        <li key={index} sx={styles.row}>
          <span sx={styles.rank}>{index + 1}</span>
          <Skeleton sx={styles.coverSkeleton} />
          <div sx={styles.main}>
            <Skeleton style={{ width: `${72 - index * 5}%` }} sx={styles.title} text />
            <div sx={styles.track} />
          </div>
          <span sx={[styles.value, styles.valueSkeleton]}>
            <SkeletonText width="2.25rem" />
          </span>
        </li>
      ))}
    </ol>
  )
}
