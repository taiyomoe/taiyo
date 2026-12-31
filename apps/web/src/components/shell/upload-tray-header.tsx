import * as stylex from "@stylexjs/stylex"
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Close,
  CloudUpload,
} from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"
import type { summarize } from "@/features/uploads/lib/chapter-batch/upload-store"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  header: {
    gap: "0.75rem",
    paddingBlock: "0.875rem",
    paddingInline: "1rem",
    alignItems: "center",
    display: "flex",
  },
  headerIcon: {
    color: colors.mutedForeground,
    flexShrink: 0,
  },
  headerIconDone: {
    color: colors.success,
  },
  headerText: {
    gap: "0.125rem",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: "0.9375rem",
    fontWeight: 600,
  },
  headerMeta: {
    gap: "0.625rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    fontSize: "0.8125rem",
    fontVariantNumeric: "tabular-nums",
  },
  hidden: {
    visibility: "hidden",
  },
  failed: {
    gap: "0.25rem",
    alignItems: "center",
    color: colors.destructive,
    display: "inline-flex",
  },
})

export function UploadTrayHeader({
  summary,
  open,
  onToggle,
  onDismiss,
}: {
  summary: ReturnType<typeof summarize>
  open: boolean
  onToggle: () => void
  onDismiss: () => void
}) {
  return (
    <div sx={styles.header}>
      {summary.busy ? (
        <CloudUpload {...stylex.props(styles.headerIcon)} />
      ) : (
        <CheckCircle {...stylex.props(styles.headerIcon, styles.headerIconDone)} />
      )}
      <div sx={styles.headerText}>
        <span sx={styles.headerTitle}>
          {summary.busy ? m.uploads_title_active() : m.uploads_title_done()}
        </span>
        <span sx={styles.headerMeta}>
          <span>{m.uploads_progress({ done: summary.done, total: summary.total })}</span>
          {summary.failed > 0 ? (
            <span sx={styles.failed}>
              <AlertCircle size={12} />
              {m.uploads_failed({ count: summary.failed })}
            </span>
          ) : null}
        </span>
      </div>
      <Button
        aria-expanded={open}
        aria-label={open ? m.uploads_collapse() : m.uploads_expand()}
        onClick={onToggle}
        size="icon-sm"
        variant="ghost"
      >
        {open ? <ChevronDown /> : <ChevronUp />}
      </Button>
      {/* Its place is kept while the uploads run: appearing at the end of the row, it pushed the
          expand button left, under a finger about to press it. */}
      <Button
        aria-hidden={summary.busy || undefined}
        aria-label={m.uploads_dismiss()}
        inert={summary.busy}
        onClick={onDismiss}
        size="icon-sm"
        sx={summary.busy ? styles.hidden : undefined}
        variant="ghost"
      >
        <Close />
      </Button>
    </div>
  )
}
