import * as stylex from "@stylexjs/stylex"
import { config } from "@taiyomoe/config"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, colors, font } from "@taiyomoe/ui/styles/tokens.stylex"
import { useQuery } from "@tanstack/react-query"
import { useDeferredValue } from "react"
import { range } from "remeda"
import { formatNumber } from "@/features/dashboard/lib/format"
import { LIBRARY_STATUS_LABELS, LIBRARY_STATUSES } from "@/features/library/lib/library-statuses"
import { type MediaStats as Stats, mediaStatsQueryOptions } from "@/features/ratings/api/ratings"
import { StarGlyph } from "@/features/ratings/components/star-glyph"
import { formatAverage, hasEnoughRatings } from "@/features/ratings/lib/ratings"
import { profileStyles } from "@/features/users/components/profile/profile-styles"
import { BarList } from "@/features/users/components/profile/tabs/bar-list"
import { StatsCard } from "@/features/users/components/profile/tabs/stats-card"
import { statsStyles } from "@/features/users/components/profile/tabs/stats-styles"
import { getErrorMessage } from "@/lib/errors"
import { isSingular } from "@/lib/plural"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  top: {
    gap: "1.25rem",
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 1fr)",
      [breakpoints.lg]: "minmax(0, 1fr) minmax(0, 2fr)",
    },
  },
  score: {
    gap: "0.5rem",
    alignItems: "baseline",
    display: "flex",
    flexWrap: "wrap",
  },
  average: {
    margin: 0,
    fontFamily: font.mono,
    fontSize: "2.5rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 700,
    lineHeight: 1,
  },
  max: {
    color: colors.mutedForeground,
    fontFamily: font.mono,
    fontSize: "1rem",
    fontWeight: 600,
  },
  scoreLabel: {
    gap: "0.375rem",
    alignItems: "center",
    display: "inline-flex",
    fontFamily: font.mono,
    fontVariantNumeric: "tabular-nums",
  },
  star: {
    color: colors.warning,
    flexShrink: 0,
    height: "0.875rem",
    width: "0.875rem",
  },
  skeletonAverage: {
    width: "6rem",
  },
  skeletonBars: {
    gap: "0.75rem",
    display: "flex",
    flexDirection: "column",
  },
  skeletonBar: {
    gap: "0.375rem",
    display: "flex",
    flexDirection: "column",
  },
  // A line in the type of `BarList`'s label row, so each loaded row keeps the placeholder's height.
  skeletonLabel: {
    fontSize: "0.875rem",
    width: "4rem",
  },
  skeletonTrack: {
    borderRadius: 4,
    height: "0.5rem",
  },
})
const ratingsNote = (count: number) =>
  isSingular(count)
    ? m.rating_count_one({ count: formatNumber(count) })
    : m.rating_count({ count: formatNumber(count) })

function Score({ rating }: { rating: Stats["rating"] }) {
  const { count, average } = rating

  return (
    <StatsCard flush note={ratingsNote(count)} title={m.media_stats_score()}>
      {average === null || !hasEnoughRatings(count) ? (
        <p sx={profileStyles.empty}>
          {count === 0
            ? m.media_stats_no_ratings()
            : m.rating_not_enough_title({ min: config.ratings.minCountForAverage })}
        </p>
      ) : (
        <p
          aria-label={m.rating_community_label({
            average: formatAverage(average),
            max: config.ratings.maxScore,
            count: formatNumber(count),
          })}
          sx={styles.score}
        >
          <span aria-hidden sx={styles.average}>
            {formatAverage(average)}
          </span>
          <span aria-hidden sx={styles.max}>
            / {config.ratings.maxScore}
          </span>
        </p>
      )}
    </StatsCard>
  )
}

function BarsSkeleton({ rows }: { rows: number }) {
  return (
    <div sx={styles.skeletonBars}>
      {range(0, rows).map((index) => (
        <div key={index} sx={styles.skeletonBar}>
          <Skeleton sx={styles.skeletonLabel} text />
          <Skeleton sx={styles.skeletonTrack} />
        </div>
      ))}
    </div>
  )
}

function MediaStatsSkeleton() {
  return (
    <div aria-hidden sx={statsStyles.root}>
      <div sx={styles.top}>
        <StatsCard flush title={m.media_stats_score()}>
          <Skeleton sx={[styles.average, styles.skeletonAverage]} text />
        </StatsCard>
        <StatsCard flush title={m.media_stats_distribution()}>
          <BarsSkeleton rows={config.ratings.maxScore} />
        </StatsCard>
      </div>
      <StatsCard title={m.media_stats_library()}>
        <BarsSkeleton rows={LIBRARY_STATUSES.length} />
      </StatsCard>
    </div>
  )
}

export function MediaStats({ mediaId }: { mediaId: string }) {
  const contentRatings = useDeferredValue(useSettings().contentRating)
  const stats = useQuery(mediaStatsQueryOptions(mediaId, contentRatings))

  if (stats.data === undefined) {
    return stats.error === null ? (
      <MediaStatsSkeleton />
    ) : (
      <p sx={profileStyles.empty}>{getErrorMessage(stats.error)}</p>
    )
  }

  const { rating, library } = stats.data

  return (
    <div sx={statsStyles.root}>
      <div sx={styles.top}>
        <Score rating={rating} />
        <StatsCard flush title={m.media_stats_distribution()}>
          {rating.count === 0 ? (
            <p sx={profileStyles.empty}>{m.media_stats_no_ratings()}</p>
          ) : (
            <BarList
              items={[...rating.distribution].reverse().map((row) => ({
                key: String(row.score),
                label: (
                  <span sx={styles.scoreLabel}>
                    <StarGlyph sx={styles.star} />
                    {row.score}
                  </span>
                ),
                value: row.count,
                title: m.media_stats_distribution_row({
                  score: row.score,
                  count: formatNumber(row.count),
                }),
              }))}
            />
          )}
        </StatsCard>
      </div>
      <StatsCard
        note={
          isSingular(library.total)
            ? m.media_stats_library_total_one({ count: formatNumber(library.total) })
            : m.media_stats_library_total({ count: formatNumber(library.total) })
        }
        title={m.media_stats_library()}
      >
        {library.total === 0 ? (
          <p sx={profileStyles.empty}>{m.media_stats_no_library()}</p>
        ) : (
          <BarList
            items={LIBRARY_STATUSES.map((status) => ({
              key: status,
              label: LIBRARY_STATUS_LABELS[status](),
              value: library.byStatus[status],
              title: `${LIBRARY_STATUS_LABELS[status]()}: ${formatNumber(library.byStatus[status])}`,
            }))}
          />
        )}
      </StatsCard>
    </div>
  )
}
