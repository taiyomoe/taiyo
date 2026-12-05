import * as stylex from "@stylexjs/stylex"
import { Check, Clock, ExternalLink, Eye, EyeOff, Globe } from "@taiyomoe/ui/components/icons"
import { breakpoints, colors, consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { LatestChapter } from "@/features/chapters/api/chapters"
import { LanguageFlag } from "@/components/flags/flags"
import { getLanguageCode } from "@/components/flags/language-flags"
import { TimeAgo } from "@/components/time/time-ago"
import { ChapterGroups } from "@/features/chapters/components/chapter-groups"
import { chapterListStyles } from "@/features/chapters/components/chapter-list-styles"
import { Uploader } from "@/features/chapters/components/uploader"
import { getChapterLabel } from "@/features/chapters/lib/chapter-label"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  label: {
    gap: "0.5rem",
    alignItems: "center",
    color: colors.foreground,
    display: "flex",
    fontSize: "0.875rem",
    fontWeight: 600,
    gridColumnEnd: "label",
    gridColumnStart: "label",
    gridRowEnd: "label",
    gridRowStart: "label",
    minWidth: 0,
  },
  // A tap fires a hover that sticks once the finger lifts, so only a real pointer dims the
  // links and the toggle.
  labelLink: {
    textDecoration: "none",
    color: {
      default: colors.foreground,
      [consts.hover]: {
        default: null,
        ":hover": `color-mix(in srgb, ${colors.foreground} 72%, transparent)`,
      },
    },
    transitionDuration: motion.hover,
    transitionProperty: "color",
  },
  labelRead: {
    color: colors.mutedForeground,
  },
  sourceLink: {
    alignItems: "center",
    color: {
      default: colors.mutedForeground,
      [consts.hover]: {
        default: null,
        ":hover": `color-mix(in srgb, ${colors.mutedForeground} 60%, ${colors.foreground})`,
      },
    },
    display: "inline-flex",
    flexShrink: 0,
    transitionDuration: motion.hover,
    transitionProperty: "color",
  },
  labelText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  chapterTitle: {
    color: `color-mix(in srgb, ${colors.foreground} 72%, transparent)`,
    fontWeight: 500,
  },
  chapterTitleRead: {
    color: colors.mutedForeground,
  },
  readIcon: {
    color: colors.mutedForeground,
    flexShrink: 0,
  },
  readToggle: {
    margin: 0,
    padding: 0,
    borderRadius: "0.375rem",
    borderWidth: 0,
    alignItems: "center",
    backgroundColor: "transparent",
    color: {
      default: colors.mutedForeground,
      [consts.hover]: {
        default: null,
        ":hover": `color-mix(in srgb, ${colors.mutedForeground} 60%, ${colors.foreground})`,
      },
    },
    cursor: "pointer",
    display: "inline-flex",
    flexShrink: 0,
    justifyContent: "center",
    marginInlineStart: "-0.25rem",
    outlineColor: colors.ring,
    outlineOffset: 1,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    // Marking chapters read is a run of quick taps; without this, two taps close together on
    // a phone zoom the page instead of toggling twice.
    touchAction: "manipulation",
    transitionDuration: motion.hover,
    transitionProperty: "color",
    height: "1.5rem",
    width: "1.5rem",
  },
  groups: {
    gridColumnEnd: "groups",
    gridColumnStart: "groups",
    gridRowEnd: "groups",
    gridRowStart: "groups",
  },
  time: {
    gap: "0.5rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    gridColumnEnd: "time",
    gridColumnStart: "time",
    gridRowEnd: "time",
    gridRowStart: "time",
    justifySelf: "end",
  },
  timeIcon: {
    flexShrink: 0,
  },
  uploader: {
    gridColumnEnd: "uploader",
    gridColumnStart: "uploader",
    gridRowEnd: "uploader",
    gridRowStart: "uploader",
    justifySelf: { [breakpoints.md]: "end", default: "start" },
    maxWidth: { [breakpoints.md]: "14rem", default: "100%" },
  },
})

export type ChapterListItem = Pick<
  LatestChapter,
  | "id"
  | "title"
  | "number"
  | "volume"
  | "language"
  | "createdAt"
  | "groups"
  | "uploader"
  | "externalUrl"
  | "isExternal"
> & { read?: boolean }

export function ChapterListRow({
  chapter,
  onToggleRead,
}: {
  chapter: ChapterListItem
  onToggleRead?: ((chapter: ChapterListItem, read: boolean) => void) | undefined
}) {
  const read = chapter.read === true
  const toggleLabel = read ? m.media_chapter_mark_unread() : m.media_chapter_mark_read()
  const toggle =
    onToggleRead === undefined ? null : (
      <button
        aria-label={toggleLabel}
        aria-pressed={read}
        onClick={() => {
          onToggleRead(chapter, !read)
        }}
        sx={styles.readToggle}
        title={toggleLabel}
        type="button"
      >
        {read ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    )
  const label = (
    <>
      <LanguageFlag language={chapter.language} />
      <span sx={styles.labelText} title={getLanguageCode(chapter.language)}>
        {getChapterLabel(chapter)}
        {chapter.title === null ? null : (
          <span sx={[styles.chapterTitle, read && styles.chapterTitleRead]}>
            {" "}
            – {chapter.title}
          </span>
        )}
      </span>
      {read && toggle === null ? (
        <span title={m.media_chapter_read()}>
          <Check height={14} sx={styles.readIcon} width={14} />
        </span>
      ) : null}
    </>
  )

  return (
    <li sx={chapterListStyles.chapter}>
      {chapter.isExternal ? (
        <span sx={[styles.label, read && styles.labelRead]}>
          {toggle}
          <Link
            params={{ chapterId: chapter.id }}
            title={m.chapter_external()}
            to="/chapters/$chapterId/source"
            {...stylex.props(styles.label, styles.labelLink, read && styles.labelRead)}
          >
            {label}
            <Globe size={14} {...stylex.props(styles.readIcon)} />
          </Link>
        </span>
      ) : (
        <span sx={[styles.label, read && styles.labelRead]}>
          {toggle}
          <Link
            params={{ chapterId: chapter.id }}
            to="/chapters/$chapterId"
            {...stylex.props(styles.label, styles.labelLink, read && styles.labelRead)}
          >
            {label}
          </Link>
          {chapter.externalUrl === null ? null : (
            <Link
              aria-label={m.chapter_source_link()}
              params={{ chapterId: chapter.id }}
              title={m.chapter_source_link()}
              to="/chapters/$chapterId/source"
              {...stylex.props(styles.sourceLink)}
            >
              <ExternalLink size={14} />
            </Link>
          )}
        </span>
      )}
      <span sx={styles.time}>
        <Clock size={16} {...stylex.props(styles.timeIcon)} />
        <TimeAgo date={chapter.createdAt} />
      </span>
      <ChapterGroups groups={chapter.groups} max={3} sx={styles.groups} wrap />
      <Uploader sx={styles.uploader} uploader={chapter.uploader} />
    </li>
  )
}
