import * as stylex from "@stylexjs/stylex"
import { isTagKey, tags } from "@taiyomoe/config"
import {
  breakpoints,
  colors,
  consts,
  font,
  motion,
  radius,
  text,
} from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { FeaturedMedia } from "@/features/media/api/medias"
import { getRichTextParagraphs, parseRichText } from "@/components/rich-text/rich-text-document"
import { synopsisLines } from "@/features/home/components/featured/synopsis-lines.stylex"
import { getSynopsis } from "@/features/media/lib/media-labels"
import { localizeTagName } from "@/lib/locale"

const MAX_GENRES = 8
const styles = stylex.create({
  details: {
    gap: { default: "0.375rem", [breakpoints.md]: "0.75rem" },
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    maxWidth: "52rem",
    minWidth: 0,
  },
  title: {
    margin: 0,
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
    // A tap fires a hover that sticks once the finger lifts, so only a real pointer dims it.
    color: {
      default: colors.foreground,
      [consts.hover]: {
        default: colors.foreground,
        ":has(> a:hover)": `color-mix(in srgb, ${colors.foreground} 75%, ${colors.background})`,
      },
    },
    display: "-webkit-box",
    flexShrink: 0,
    fontFamily: font.heading,
    fontSize: { default: text.xl, [breakpoints.md]: "2.5rem" },
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
    lineHeight: 1.2,
    overflowWrap: "anywhere",
    transitionDuration: motion.hover,
    transitionProperty: "color",
    transitionTimingFunction: "ease",
  },
  titleLink: {
    borderRadius: radius.sm,
    color: "inherit",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    textDecorationLine: "none",
  },
  authors: {
    margin: 0,
    overflow: "hidden",
    color: `color-mix(in srgb, ${colors.foreground} 85%, transparent)`,
    flexShrink: 0,
    fontSize: { default: "0.875rem", [breakpoints.md]: text.base },
    fontWeight: 600,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  genres: {
    margin: 0,
    padding: 0,
    gap: "0.375rem",
    listStyle: "none",
    overflow: "hidden",
    display: { default: "none", [breakpoints.md]: "flex" },
    flexShrink: 0,
    flexWrap: "wrap",
    maxHeight: "1.5rem",
  },
  genre: {
    borderRadius: radius.full,
    overflow: "hidden",
    paddingBlock: "0.25rem",
    paddingInline: "0.625rem",
    backgroundColor: `color-mix(in srgb, ${colors.foreground} 10%, transparent)`,
    color: colors.foreground,
    fontSize: "0.6875rem",
    fontWeight: 700,
    letterSpacing: "0.05em",
    lineHeight: "1rem",
    textOverflow: "ellipsis",
    textTransform: "uppercase",
    whiteSpace: "nowrap",
    maxWidth: "100%",
  },
  synopsisBox: {
    overflow: "hidden",
    containerType: "size",
    flexBasis: 0,
    flexGrow: 1,
    fontSize: { default: "0.875rem", [breakpoints.md]: text.lg },
    lineHeight: 1.6,
    minHeight: 0,
  },
  synopsis: {
    margin: 0,
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: {
      default: 1,
      [synopsisLines.two]: 2,
      [synopsisLines.three]: 3,
      [synopsisLines.four]: 4,
      [synopsisLines.five]: 5,
      [synopsisLines.six]: 6,
    },
    color: `color-mix(in srgb, ${colors.foreground} 80%, transparent)`,
    display: "-webkit-box",
    overflowWrap: "anywhere",
  },
})
const getGenres = (mediaTags: string[]) =>
  mediaTags
    .filter(isTagKey)
    .map((key) => tags[key])
    .filter((tag) => tag.category === "Genre")
    .slice(0, MAX_GENRES)
    .map((tag) => localizeTagName(tag.name))

export function FeaturedSlideDetails({ media }: { media: FeaturedMedia }) {
  const synopsis = getRichTextParagraphs(parseRichText(getSynopsis(media.synopsis)))
    .join(" ")
    .replace(/\s+/g, " ")
  const genres = getGenres(media.tags)

  return (
    <div sx={styles.details}>
      <h2 sx={styles.title}>
        <Link
          draggable={false}
          params={{ mediaId: media.id }}
          {...stylex.props(styles.titleLink)}
          to="/media/$mediaId"
        >
          {media.title}
        </Link>
      </h2>
      {media.authors.length > 0 ? <p sx={styles.authors}>{media.authors.join(", ")}</p> : null}
      {genres.length > 0 ? (
        <ul sx={styles.genres}>
          {genres.map((genre) => (
            <li key={genre} sx={styles.genre}>
              {genre}
            </li>
          ))}
        </ul>
      ) : null}
      {synopsis === "" ? null : (
        <div sx={styles.synopsisBox}>
          <p sx={styles.synopsis}>{synopsis}</p>
        </div>
      )}
    </div>
  )
}
