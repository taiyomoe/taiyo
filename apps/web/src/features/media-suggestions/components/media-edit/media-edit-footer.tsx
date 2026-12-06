import * as stylex from "@stylexjs/stylex"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { breakpoints, colors, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { ErrorStatus } from "@/components/feedback/error-alert"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  footer: {
    padding: "0.75rem",
    borderColor: colors.border,
    borderRadius: {
      default: "calc(1.125rem + 0.75rem + 1px)",
      [breakpoints.sm]: "calc(1rem + 0.75rem + 1px)",
    },
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.75rem",
    // Stuck to the bottom of the screen, the footer grows upward: aligned on their last baselines,
    // a message that wraps adds lines above the buttons' line and leaves the buttons in place.
    alignItems: stylex.firstThatWorks("last baseline", "baseline"),
    backdropFilter: "blur(12px)",
    backgroundColor: `color-mix(in srgb, ${colors.card} 92%, transparent)`,
    boxShadow: shadows.overlay,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingInlineStart: "1.25rem",
    position: "sticky",
    zIndex: 10,
    bottom: "1rem",
  },
  // The message takes the room left beside the buttons and wraps inside it.
  footerText: {
    color: colors.mutedForeground,
    flexBasis: "12rem",
    flexGrow: 1,
    fontSize: "0.875rem",
  },
  footerActions: {
    gap: "0.5rem",
    display: "flex",
    flexDirection: { default: "row", [breakpoints.maxSm]: "column-reverse" },
    marginInlineStart: "auto",
    width: { default: null, [breakpoints.maxSm]: "100%" },
  },
})

export function MediaEditFooter({
  mediaId,
  direct,
  error,
  failure,
  changedCount,
  pending,
  onSubmit,
}: {
  mediaId: string
  direct: boolean
  /** What still keeps the changes from being sent. */
  error: string | null
  /** Why the last attempt to send them failed. */
  failure: string | null
  changedCount: number
  pending: boolean
  onSubmit: () => void
}) {
  return (
    <div sx={styles.footer}>
      <ErrorStatus error={error === null ? failure : null} sx={styles.footerText}>
        {error ??
          (changedCount === 0
            ? m.media_edit_no_changes()
            : m.media_edit_changed_count({ count: changedCount }))}
      </ErrorStatus>
      <div sx={styles.footerActions}>
        <Button
          render={<Link params={{ mediaId }} search={{ tab: "info" }} to="/media/$mediaId" />}
          variant="outline"
        >
          {m.cancel()}
        </Button>
        <Button disabled={changedCount === 0 || error !== null || pending} onClick={onSubmit}>
          {direct ? m.media_edit_save() : m.media_edit_submit()}
        </Button>
      </div>
    </div>
  )
}
