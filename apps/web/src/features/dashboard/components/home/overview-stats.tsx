import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { homeStyles } from "@/features/dashboard/components/home/home-styles"
import { formatNumber } from "@/features/dashboard/lib/format"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  skeleton: {
    width: "2.5rem",
  },
})

/**
 * A count of the home page, or its placeholder while it loads: a line in the figure's own type,
 * which it inherits from the `dd`, so the count lands in its place.
 */
export function StatValue({ value }: { value: number | undefined }) {
  return (
    <dd sx={homeStyles.statValue}>
      {value === undefined ? <Skeleton sx={styles.skeleton} text /> : formatNumber(value)}
    </dd>
  )
}

export function OverviewStats({
  counts,
  acceptedLabel,
}: {
  counts: { pending: number; accepted: number; rejected: number } | undefined
  acceptedLabel: string
}) {
  return (
    <dl sx={homeStyles.stats}>
      {[
        { label: m.home_overview_pending(), value: counts?.pending },
        { label: acceptedLabel, value: counts?.accepted },
        { label: m.home_overview_rejected(), value: counts?.rejected },
      ].map((stat) => (
        <div key={stat.label} sx={homeStyles.stat}>
          <dt sx={homeStyles.statLabel}>{stat.label}</dt>
          <StatValue value={stat.value} />
        </div>
      ))}
    </dl>
  )
}
