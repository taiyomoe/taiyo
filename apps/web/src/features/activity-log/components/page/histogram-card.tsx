import type { AuditLogHistogramInterval } from "@taiyomoe/audit/query"
import type { ReactNode } from "react"
// oxlint-disable-next-line no-unused-vars
import * as stylex from "@stylexjs/stylex"
import type { AuditLogHistogram } from "@/features/activity-log/api/audit-logs"
import { HistogramLegend } from "@/features/activity-log/components/histogram/histogram-legend"
import { HISTOGRAM_HEIGHT, LogHistogram } from "@/features/activity-log/components/log-histogram"
import { pageStyles } from "@/features/activity-log/components/page/page-styles"
import { describeInterval } from "@/features/activity-log/lib/format"
import { CardNote } from "@/features/dashboard/components/overview/card-note"
import { CardSkeleton } from "@/features/dashboard/components/overview/card-skeleton"
import { DashboardCard } from "@/features/dashboard/components/overview/dashboard-card"
import { m } from "@/paraglide/messages"

export function HistogramCard({
  blocked,
  histogram,
  interval,
  rangeLabel,
  stale,
  to,
  onZoom,
}: {
  blocked: boolean
  histogram: AuditLogHistogram | undefined
  interval: AuditLogHistogramInterval
  rangeLabel: string
  stale: boolean
  to: string
  onZoom: (range: { from: string; to: string }) => void
}) {
  // Laid out like the chart below: the same block, the same height and the legend, which does not
  // depend on the data. The generic placeholder was shorter, and the results card jumped down.
  let content: ReactNode = (
    <div aria-busy>
      <CardSkeleton minHeight={HISTOGRAM_HEIGHT} />
      <HistogramLegend />
    </div>
  )

  if (blocked) {
    content = <CardNote>{m.activity_fix_query()}</CardNote>
  } else if (histogram !== undefined) {
    content = (
      <div aria-busy={stale} sx={pageStyles.stale}>
        <LogHistogram histogram={histogram} onZoom={onZoom} to={to} />
      </div>
    )
  }

  return (
    <DashboardCard
      subtitle={m.activity_histogram_subtitle({
        range: rangeLabel,
        interval: describeInterval(histogram?.interval ?? interval),
      })}
      title={m.activity_histogram_title()}
    >
      {content}
    </DashboardCard>
  )
}
