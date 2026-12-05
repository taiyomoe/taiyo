import * as stylex from "@stylexjs/stylex"
import { useSuspenseQuery } from "@tanstack/react-query"
import { useDeferredValue } from "react"
import { mediaQueryOptions } from "@/features/media/api/medias"
import { Cover } from "@/features/media/components/cover"
import { MediaLockdown } from "@/features/media/components/media-lockdown/media-lockdown"
import { MediaBackdrop } from "@/features/media/components/media-page/media-backdrop"
import { MediaHeader } from "@/features/media/components/media-page/media-header"
import { mediaPageStyles } from "@/features/media/components/media-page/media-page-styles"
import { MediaTabs } from "@/features/media/components/media-page/media-tabs"
import { SignedInActions } from "@/features/media/components/media-sidebar/signed-in-actions"
import { useMediaCommands } from "@/features/media/hooks/use-media-commands"
import { getMainTitle } from "@/features/media/lib/media-labels"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  root: {
    isolation: "isolate",
    position: "relative",
  },
  // The small viewport height stays put while the mobile address bar slides away, so the locked
  // page does not grow and shrink under the placard as the visitor scrolls.
  locked: {
    minHeight: "calc(100svh - var(--navbar-height))",
  },
  actionsSlot: {
    gridColumnEnd: "actions",
    gridColumnStart: "actions",
    gridRowEnd: "actions",
    gridRowStart: "actions",
  },
})

export function MediaPageContent({ mediaId, canEdit }: { mediaId: string; canEdit: boolean }) {
  const { data: media } = useSuspenseQuery(mediaQueryOptions(mediaId))
  const locked = media.flag === "LOCKED"
  const title = getMainTitle(media.titles)

  useMediaCommands(media)

  const contentRatings = useDeferredValue(useSettings().contentRating)
  const backdrop =
    media.banners.find((banner) => contentRatings.includes(banner.contentRating))?.url ??
    media.covers.find((cover) => cover.isMainCover)?.url ??
    null

  return (
    <div sx={[styles.root, locked && styles.locked]}>
      <MediaBackdrop src={backdrop} />
      <div inert={locked} sx={mediaPageStyles.layout}>
        <aside sx={mediaPageStyles.aside}>
          <div sx={mediaPageStyles.coverSlot}>
            <Cover
              alt={title ?? ""}
              priority="high"
              src={media.covers.find((cover) => cover.isMainCover)?.url ?? null}
              sx={mediaPageStyles.cover}
            />
          </div>
          {locked ? null : (
            <div sx={styles.actionsSlot}>
              <SignedInActions canEdit={canEdit} mediaId={mediaId} />
            </div>
          )}
        </aside>
        <div sx={mediaPageStyles.main}>
          <MediaHeader media={media} />
          {locked ? null : <MediaTabs media={media} />}
        </div>
      </div>
      {locked ? (
        <MediaLockdown canEdit={canEdit} mediaId={mediaId} title={title ?? m.media_untitled()} />
      ) : null}
    </div>
  )
}
