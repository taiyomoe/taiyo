import * as stylex from "@stylexjs/stylex"
import { breakpoints, colors } from "@taiyomoe/ui/styles/tokens.stylex"
import { dateRangeStyles } from "@/features/activity-log/components/date-range/date-range-styles"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  rangeSegment: {
    flex: "1",
    justifyContent: "flex-start",
  },
  rangeText: {
    gap: "0.5rem",
    alignItems: "baseline",
    display: "flex",
    flexGrow: 1,
    minWidth: 0,
  },
  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    minWidth: 0,
  },
  // A hint, not the range: on a phone it would be cut mid-word beside the refresh button.
  showDates: {
    color: colors.mutedForeground,
    display: { default: null, [breakpoints.maxSm]: "none" },
    flexShrink: 0,
    fontSize: "0.8125rem",
    marginInlineStart: "auto",
    whiteSpace: "nowrap",
  },
})

export function RangeSummaryButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      sx={[dateRangeStyles.segment, styles.rangeSegment, dateRangeStyles.last]}
      type="button"
    >
      <span sx={styles.rangeText}>
        <span sx={styles.label}>{label}</span>
        <span sx={styles.showDates}>{m.activity_show_dates()}</span>
      </span>
    </button>
  )
}
