import * as stylex from "@stylexjs/stylex"
import { Star } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, consts, motion, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { useInfiniteQuery } from "@tanstack/react-query"
import { range, uniqueBy } from "remeda"
import {
  type ImageCollection,
  type LibraryImage,
  myCommentImagesQueryOptions,
  useFavoriteCommentImage,
} from "@/features/comments/api/comment-images"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  scroll: {
    overscrollBehavior: "contain",
    height: "17rem",
    overflowY: "auto",
  },
  grid: {
    gap: "0.375rem",
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  cell: {
    borderRadius: radius.md,
    overflow: "hidden",
    aspectRatio: "1",
    backgroundColor: colors.well,
    boxShadow: shadows.sunken,
    position: "relative",
  },
  pick: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    cursor: "pointer",
    display: "block",
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    height: "100%",
    width: "100%",
  },
  thumb: {
    display: "block",
    objectFit: "cover",
    // A tap fires a hover that sticks once the finger lifts, so only a real pointer zooms it.
    transform: { default: "scale(1)", [consts.hover]: { default: null, ":hover": "scale(1.04)" } },
    transitionDuration: { default: motion.enter, [consts.reducedMotion]: "0s" },
    transitionProperty: "transform",
    height: "100%",
    width: "100%",
  },
  star: {
    position: "absolute",
    right: "0.25rem",
    top: "0.25rem",
  },
  starOn: {
    color: colors.warning,
  },
  skeleton: {
    borderRadius: radius.md,
    aspectRatio: "1",
  },
  // As tall as the grid it replaces: the picker opens above its button, so a shorter empty
  // state would make the popup jump when a tab switches between an empty and a full collection.
  empty: {
    margin: 0,
    paddingInline: "1rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    fontSize: "0.8125rem",
    justifyContent: "center",
    lineHeight: 1.5,
    textAlign: "center",
  },
  footer: {
    display: "flex",
    justifyContent: "center",
    paddingTop: "0.5rem",
  },
})

export function ImagePickerGrid({
  collection,
  onPick,
}: {
  collection: ImageCollection
  onPick: (image: LibraryImage) => void
}) {
  const query = useInfiniteQuery(myCommentImagesQueryOptions(collection))
  const favorite = useFavoriteCommentImage()
  const images = uniqueBy(query.data?.pages.flatMap((page) => page.data) ?? [], (image) => image.id)

  if (query.isPending) {
    return (
      <div sx={[styles.scroll, styles.grid]}>
        {range(0, 9).map((index) => (
          <Skeleton key={index} sx={styles.skeleton} />
        ))}
      </div>
    )
  }

  if (images.length === 0) {
    return (
      <p sx={[styles.scroll, styles.empty]}>
        {collection === "favorites"
          ? m.comments_picker_favorites_empty()
          : m.comments_picker_uploads_empty()}
      </p>
    )
  }

  return (
    <div sx={styles.scroll}>
      <div sx={styles.grid}>
        {images.map((image) => (
          <div key={image.id} sx={styles.cell}>
            <button
              aria-label={m.comments_picker_insert()}
              onClick={() => {
                onPick(image)
              }}
              sx={styles.pick}
              type="button"
            >
              <img alt="" decoding="async" loading="lazy" src={image.url} sx={styles.thumb} />
            </button>
            <Button
              aria-label={
                image.favorited ? m.comments_image_unfavorite() : m.comments_image_favorite()
              }
              aria-pressed={image.favorited}
              onClick={() => {
                favorite.mutate({ id: image.id, favorited: !image.favorited })
              }}
              size="icon-xs"
              sx={[styles.star, image.favorited && styles.starOn]}
              variant="secondary"
            >
              <Star />
            </Button>
          </div>
        ))}
      </div>
      {query.hasNextPage ? (
        <div sx={styles.footer}>
          <Button
            loading={query.isFetchingNextPage}
            onClick={() => {
              void query.fetchNextPage()
            }}
            size="sm"
            variant="ghost"
          >
            {m.comments_load_more()}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
