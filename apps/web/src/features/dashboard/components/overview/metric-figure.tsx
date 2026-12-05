import * as stylex from "@stylexjs/stylex"
import type { DashboardOverview } from "@/features/dashboard/api/overview"
import { CardFigure } from "@/features/dashboard/components/overview/card-figure"
import { Delta } from "@/features/dashboard/components/overview/delta"
import { formatCompact, getDelta } from "@/features/dashboard/lib/format"

const styles = stylex.create({
  // The delta's line, held while it loads so the subtitle beside it wraps where it will end up.
  deltaSlot: {
    display: "block",
    height: "1.25rem",
  },
})

export function MetricFigure({
  metric,
  compare,
}: {
  metric: DashboardOverview["metrics"]["reads"] | undefined
  compare: boolean
}) {
  if (metric === undefined) {
    return (
      <CardFigure value={undefined}>{compare ? <span sx={styles.deltaSlot} /> : null}</CardFigure>
    )
  }

  return (
    <CardFigure value={formatCompact(metric.total)}>
      {compare ? <Delta value={getDelta(metric.total, metric.previousTotal)} /> : null}
    </CardFigure>
  )
}
