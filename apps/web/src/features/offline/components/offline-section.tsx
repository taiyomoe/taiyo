import * as stylex from "@stylexjs/stylex"
import { Close, Download, Trash } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { LabelStack } from "@taiyomoe/ui/components/ui/label-stack"
import { Progress } from "@taiyomoe/ui/components/ui/progress"
import { Separator } from "@taiyomoe/ui/components/ui/separator"
import { colors, consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { OfflineChapterSource } from "@/features/offline/lib/offline-chapters"
import { useOfflineChapters } from "@/features/offline/hooks/use-offline-chapters"
import { SettingSection } from "@/features/reader/components/sheet/setting-controls"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  row: {
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
  },
  status: {
    gap: "0.125rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  label: {
    fontSize: "0.875rem",
    fontWeight: 500,
  },
  hint: {
    margin: 0,
    color: colors.mutedForeground,
    fontSize: "0.75rem",
  },
  error: {
    margin: 0,
    color: colors.destructive,
    fontSize: "0.75rem",
  },
  others: {
    margin: 0,
    padding: 0,
    gap: "0.25rem",
    listStyle: "none",
    display: "flex",
    flexDirection: "column",
  },
  other: {
    textDecoration: "none",
    color: {
      default: colors.mutedForeground,
      [consts.hover]: { default: colors.mutedForeground, ":hover": colors.foreground },
    },
    fontSize: "0.8125rem",
    transitionDuration: motion.hover,
    transitionProperty: "color",
  },
  // The download progress counts up page by page: fixed-width digits keep the label still.
  progress: {
    fontVariantNumeric: "tabular-nums",
  },
  pending: {
    visibility: "hidden",
  },
  actions: {
    flexShrink: 0,
  },
})

type OfflineAction = "cancel" | "download" | "remove"

function currentAction(downloading: boolean, downloaded: boolean): OfflineAction {
  if (downloading) {
    return "cancel"
  }

  return downloaded ? "remove" : "download"
}

export function OfflineSection({
  source,
}: {
  source: Omit<OfflineChapterSource, "contentRatings">
}) {
  const offline = useOfflineChapters()
  const contentRatings = useSettings().contentRating

  if (!offline.supported) {
    return null
  }

  const progress = offline.downloads.get(source.id)
  const downloaded = offline.chapters.some((chapter) => chapter.id === source.id)
  const others = offline.chapters.filter(
    (chapter) => chapter.mediaId === source.mediaId && chapter.id !== source.id,
  )
  const downloadedLabel = downloaded ? m.offline_available() : m.offline_not_downloaded()
  const current = currentAction(progress !== undefined, downloaded)

  // The section brings its own separator: it renders nothing where offline reading isn't
  // supported, and a separator left in the sheet would then double the one above it.
  return (
    <>
      <SettingSection title={m.reader_section_offline()}>
        <div sx={styles.row}>
          <div sx={styles.status}>
            {/* Until the saved chapters are read, the line keeps its place without claiming
              either state. */}
            <span sx={[styles.label, styles.progress, !offline.loaded && styles.pending]}>
              {progress === undefined
                ? downloadedLabel
                : m.offline_downloading({ done: progress.done, total: progress.total })}
            </span>
            {offline.failed.has(source.id) ? (
              <p sx={styles.error}>{m.offline_failed()}</p>
            ) : (
              <p sx={styles.hint}>{m.offline_hint()}</p>
            )}
          </div>
          {/* Download, Cancel and Remove share one cell and stretch to the widest, so pressing one
            swaps the label in a button that doesn't change size, and the next tap lands where it
            was aimed. */}
          <LabelStack
            align="stretch"
            current={current}
            labels={{
              download: (
                <Button
                  disabled={!offline.loaded}
                  onClick={() => {
                    offline.download({ ...source, contentRatings })
                  }}
                  size="sm"
                  variant="outline"
                >
                  <Download />
                  {m.offline_download()}
                </Button>
              ),
              cancel: (
                <Button
                  onClick={() => {
                    offline.cancel(source.id)
                  }}
                  size="sm"
                  variant="ghost"
                >
                  <Close />
                  {m.cancel()}
                </Button>
              ),
              remove: (
                <Button
                  onClick={() => {
                    void offline.remove(source.id)
                  }}
                  size="sm"
                  variant="outline"
                >
                  <Trash />
                  {m.offline_remove()}
                </Button>
              ),
            }}
            sx={styles.actions}
          />
        </div>
        {progress === undefined ? null : (
          <Progress
            aria-label={m.offline_downloading({ done: progress.done, total: progress.total })}
            max={progress.total}
            value={progress.done}
          />
        )}
        {others.length === 0 ? null : (
          <ul aria-label={m.offline_others()} sx={styles.others}>
            {others.map((chapter) => (
              <li key={chapter.id}>
                <Link
                  params={{ chapterId: chapter.id }}
                  to="/chapters/$chapterId"
                  {...stylex.props(styles.other)}
                >
                  {m.offline_other_chapter({ chapter: chapter.label, pages: chapter.pageCount })}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SettingSection>
      <Separator />
    </>
  )
}
