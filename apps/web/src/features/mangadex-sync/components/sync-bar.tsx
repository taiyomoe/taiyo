import * as stylex from "@stylexjs/stylex"
import { Refresh } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { colors, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { ErrorStatus } from "@/components/feedback/error-alert"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  bar: {
    padding: "0.75rem",
    borderColor: colors.border,
    borderRadius: radius.xxl,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "1rem",
    // Stuck to the bottom of the screen, the bar grows upward: aligned on their last baselines, a
    // message that wraps adds lines above the buttons' line and leaves the buttons in place.
    alignItems: stylex.firstThatWorks("last baseline", "baseline"),
    backgroundColor: colors.card,
    boxShadow: shadows.raised,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingInlineStart: "1.25rem",
    position: "sticky",
    zIndex: 1,
    bottom: "1rem",
  },
  // The request's error takes this line, beside the button that was pressed: above the bar, it
  // pushed the bar down.
  summary: {
    color: colors.mutedForeground,
    flexBasis: "12rem",
    flexGrow: 1,
    fontSize: "0.875rem",
    // The counts change with every checkbox; even digits keep the line from shifting as they do.
    fontVariantNumeric: "tabular-nums",
  },
  actions: {
    gap: "0.5rem",
    display: "flex",
    flexWrap: "wrap",
  },
})

export function SyncBar({
  picked,
  covers,
  chapters,
  failure,
  pending,
  refreshing,
  onRefresh,
  onStart,
}: {
  picked: number
  covers: number
  chapters: number
  /** Why the last start failed. */
  failure: string | null
  pending: boolean
  refreshing: boolean
  onRefresh: () => void
  onStart: () => void
}) {
  return (
    <div sx={styles.bar}>
      <ErrorStatus error={failure} sx={styles.summary}>
        {picked === 0
          ? m.mangadex_bar_nothing()
          : m.mangadex_bar_summary({ count: picked, covers, chapters })}
      </ErrorStatus>
      <div sx={styles.actions}>
        <Button disabled={refreshing || pending} onClick={onRefresh} variant="outline">
          <Refresh />
          {m.mangadex_refresh()}
        </Button>
        <Button disabled={picked === 0 || pending} onClick={onStart}>
          {m.mangadex_start()}
        </Button>
      </div>
    </div>
  )
}
