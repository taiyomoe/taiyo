import * as stylex from "@stylexjs/stylex"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@taiyomoe/ui/components/ui/tabs"
import { breakpoints, colors, font, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useQuery } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { useDeferredValue } from "react"
import type { Media } from "@/features/media/api/medias"
import type { MEDIA_TABS } from "@/features/media/lib/media-page"
import { SoonBadge } from "@/components/feedback/soon-badge"
import { mediaChapterFacetsQueryOptions } from "@/features/chapters/api/chapters"
import { CommentSection } from "@/features/comments/components/comment-section"
import { useCommentCount } from "@/features/comments/hooks/use-comment-count"
import { MediaBanners } from "@/features/media/components/media-banners/media-banners"
import { MediaChapters } from "@/features/media/components/media-chapters/media-chapters"
import { MediaCovers } from "@/features/media/components/media-covers/media-covers"
import { MediaInfo } from "@/features/media/components/media-info/media-info"
import { MediaStats } from "@/features/ratings/components/media-stats"
import { ReviewSection, useReviewCount } from "@/features/reviews/components/review-section"
import { getPermissions } from "@/lib/permissions"
import { useSession } from "@/lib/session"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

type MediaTab = (typeof MEDIA_TABS)[number]

const DISABLED_TABS = [{ value: "related", label: m.media_tab_related }] as const
const routeApi = getRouteApi("/_authed/media/$mediaId")
const styles = stylex.create({
  tabs: {
    gap: "1.5rem",
    gridColumnEnd: "tabs",
    gridColumnStart: "tabs",
    gridRowEnd: "tabs",
    gridRowStart: "tabs",
    minWidth: 0,
  },
  tabList: {
    scrollbarWidth: "none",
    maxWidth: "100%",
    overflowX: "auto",
    // Reaching the end of the tabs must not hand the swipe to the page, where a horizontal
    // overscroll reads as "back" on some phones.
    overscrollBehaviorX: "contain",
  },
  tab: {
    flexShrink: 0,
  },
  soonTab: {
    display: { default: "none", [breakpoints.sm]: "flex" },
  },
  soonBadge: {
    marginInlineStart: "0.375rem",
  },
  tabCount: {
    borderRadius: radius.full,
    paddingInline: "0.4375rem",
    backgroundColor: `color-mix(in srgb, ${colors.foreground} 8%, transparent)`,
    color: colors.mutedForeground,
    fontFamily: font.mono,
    fontSize: "0.6875rem",
    fontWeight: 600,
    lineHeight: "1.125rem",
    marginInlineStart: "0.375rem",
  },
})

export function MediaTabs({ media }: { media: Media }) {
  const { tab = "chapters", lang, comment } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const contentRatings = useDeferredValue(useSettings().contentRating)
  const facets = useQuery(
    mediaChapterFacetsQueryOptions(media.id, { contentRatings, language: lang }),
  )
  const commentCount = useCommentCount({ type: "MEDIA", id: media.id })
  const reviewCount = useReviewCount(media.id)
  const canManage = getPermissions(useSession().user)("media.update")
  const coverCount = media.covers.filter((cover) =>
    contentRatings.includes(cover.contentRating),
  ).length
  const bannerCount = media.banners.filter((banner) =>
    contentRatings.includes(banner.contentRating),
  ).length

  return (
    <Tabs
      onValueChange={(value: MediaTab) => {
        void navigate({
          replace: true,
          resetScroll: false,
          search: (previous) => ({ ...previous, tab: value === "chapters" ? undefined : value }),
        })
      }}
      sx={styles.tabs}
      value={tab}
    >
      <TabsList sx={styles.tabList} variant="underline">
        <TabsTab sx={styles.tab} value="info">
          {m.media_tab_information()}
        </TabsTab>
        <TabsTab sx={styles.tab} value="chapters">
          {m.media_tab_chapters()}
          {facets.data === undefined ? null : <span sx={styles.tabCount}>{facets.data.total}</span>}
        </TabsTab>
        <TabsTab sx={styles.tab} value="covers">
          {m.media_tab_covers()}
          {coverCount === 0 ? null : <span sx={styles.tabCount}>{coverCount}</span>}
        </TabsTab>
        <TabsTab sx={styles.tab} value="banners">
          {m.media_tab_banners()}
          {bannerCount === 0 ? null : <span sx={styles.tabCount}>{bannerCount}</span>}
        </TabsTab>
        <TabsTab sx={styles.tab} value="comments">
          {m.media_tab_comments()}
          {commentCount === undefined || commentCount === 0 ? null : (
            <span sx={styles.tabCount}>{commentCount}</span>
          )}
        </TabsTab>
        <TabsTab sx={styles.tab} value="reviews">
          {m.media_tab_reviews()}
          {reviewCount === undefined || reviewCount === 0 ? null : (
            <span sx={styles.tabCount}>{reviewCount}</span>
          )}
        </TabsTab>
        <TabsTab sx={styles.tab} value="stats">
          {m.media_tab_stats()}
        </TabsTab>
        {DISABLED_TABS.map(({ value, label }) => (
          <TabsTab key={value} disabled sx={[styles.tab, styles.soonTab]} value={value}>
            {label()}
            <SoonBadge sx={styles.soonBadge} />
          </TabsTab>
        ))}
      </TabsList>
      <TabsPanel value="info">
        <MediaInfo media={media} />
      </TabsPanel>
      <TabsPanel value="chapters">
        <MediaChapters mediaId={media.id} />
      </TabsPanel>
      <TabsPanel value="covers">
        <MediaCovers canManage={canManage} media={media} />
      </TabsPanel>
      <TabsPanel value="banners">
        <MediaBanners canManage={canManage} media={media} />
      </TabsPanel>
      <TabsPanel value="comments">
        <CommentSection
          linkedCommentId={comment ?? null}
          target={{ type: "MEDIA", id: media.id }}
        />
      </TabsPanel>
      <TabsPanel value="reviews">
        <ReviewSection mediaId={media.id} />
      </TabsPanel>
      <TabsPanel value="stats">
        <MediaStats mediaId={media.id} />
      </TabsPanel>
    </Tabs>
  )
}
