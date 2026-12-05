import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, consts, font, motion, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { SearchHit } from "@/features/advanced-search/hooks/use-search-results"
import { CountryFlag } from "@/components/flags/flags"
import { TimeAgo } from "@/components/time/time-ago"
import { Cover, CoverSkeleton } from "@/features/media/components/cover"
import { MEDIA_TYPE_LABELS } from "@/features/media/lib/media-labels"
import { m } from "@/paraglide/messages"

const TITLE_SIZE = "0.9375rem"
const TITLE_LINE_HEIGHT = 1.35
const META_SIZE = "0.8125rem"
const META_LINE_HEIGHT = 1.4
const styles = stylex.create({
  card: {
    gap: "0.625rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  coverLink: {
    borderRadius: radius.lg,
    boxShadow: shadows.raised,
    display: "block",
    outlineColor: colors.ring,
    outlineOffset: 3,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    position: "relative",
  },
  cover: {
    width: "100%",
  },
  flag: {
    display: "inline-flex",
    position: "absolute",
    left: "0.5rem",
    top: "0.5rem",
  },
  body: {
    gap: "0.25rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  title: {
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
    // A tap fires a hover that sticks once the finger lifts, so only a real pointer dims it.
    color: {
      default: colors.foreground,
      [consts.hover]: {
        default: colors.foreground,
        ":hover": `color-mix(in srgb, ${colors.foreground} 75%, ${colors.background})`,
      },
    },
    display: "-webkit-box",
    fontFamily: font.heading,
    fontSize: TITLE_SIZE,
    fontWeight: font.weightBold,
    letterSpacing: "-0.01em",
    lineHeight: TITLE_LINE_HEIGHT,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    // A title with no space to break at, a long romanized word or a URL, would run past the card.
    overflowWrap: "anywhere",
    textDecorationLine: "none",
    transitionDuration: motion.hover,
    transitionProperty: "color",
    transitionTimingFunction: "ease",
  },
  untitled: {
    color: colors.mutedForeground,
    fontStyle: "italic",
    fontWeight: 500,
  },
  meta: {
    gap: "0.5rem",
    alignItems: "baseline",
    color: colors.mutedForeground,
    display: "flex",
    fontSize: META_SIZE,
    justifyContent: "space-between",
    lineHeight: META_LINE_HEIGHT,
    minWidth: 0,
  },
  type: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  // The skeleton's lines take the real lines' full height, not just their font size, and the title
  // gets two of them: the track is as tall as its tallest card, which almost always has a title on
  // two lines, so the cards that replace it keep the section, and the page below it, where they
  // were. The title's own style is a line clamp, so its type is repeated here.
  skeletonTitle: {
    fontSize: TITLE_SIZE,
    lineHeight: TITLE_LINE_HEIGHT,
  },
  skeletonLine: {
    width: "80%",
  },
  skeletonLineShort: {
    width: "50%",
  },
})

export function RecentlyAddedCard({ hit }: { hit: SearchHit }) {
  const title = hit.mainTitle?.title

  return (
    <article sx={styles.card}>
      <Link
        aria-label={title ?? m.media_untitled()}
        params={{ mediaId: hit.id }}
        tabIndex={-1}
        to="/media/$mediaId"
        {...stylex.props(styles.coverLink)}
      >
        <Cover src={hit.coverUrl} sx={styles.cover} />
        <span sx={styles.flag}>
          <CountryFlag country={hit.countryOfOrigin} />
        </span>
      </Link>
      <div sx={styles.body}>
        <Link
          params={{ mediaId: hit.id }}
          title={title ?? undefined}
          to="/media/$mediaId"
          {...stylex.props(styles.title)}
        >
          {title ?? <span sx={styles.untitled}>{m.media_untitled()}</span>}
        </Link>
        <div sx={styles.meta}>
          <span sx={styles.type}>{MEDIA_TYPE_LABELS[hit.type]()}</span>
          <TimeAgo date={new Date(hit.createdAt).toISOString()} />
        </div>
      </div>
    </article>
  )
}

export function RecentlyAddedCardSkeleton() {
  return (
    <div aria-hidden sx={styles.card}>
      <CoverSkeleton sx={styles.cover} />
      <div sx={styles.body}>
        <div sx={styles.skeletonTitle}>
          <Skeleton sx={styles.skeletonLine} text />
          <Skeleton sx={styles.skeletonLineShort} text />
        </div>
        <Skeleton sx={[styles.meta, styles.skeletonLineShort]} text />
      </div>
    </div>
  )
}
