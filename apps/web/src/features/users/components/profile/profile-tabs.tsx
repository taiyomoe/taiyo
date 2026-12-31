import * as stylex from "@stylexjs/stylex"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@taiyomoe/ui/components/ui/tabs"
import { colors, font, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import type { UserProfile } from "@/features/users/api/profile"
import type { ProfileTab } from "@/features/users/lib/profile-page"
import type { Session } from "@/lib/session"
import { useCommentCount } from "@/features/comments/hooks/use-comment-count"
import { UserReviews } from "@/features/reviews/components/user-reviews"
import {
  AchievementsTab,
  AchievementsTabSkeleton,
} from "@/features/users/components/profile/tabs/achievements-tab"
import { CommentsTab } from "@/features/users/components/profile/tabs/comments-tab"
import { ListsTab, ListsTabSkeleton } from "@/features/users/components/profile/tabs/lists-tab"
import { OverviewTab } from "@/features/users/components/profile/tabs/overview/overview-tab"
import { StatsTabSkeleton } from "@/features/users/components/profile/tabs/stats-skeleton"
import {
  UploadsTab,
  UploadsTabSkeleton,
} from "@/features/users/components/profile/tabs/uploads-tab"
import { createLazyComponent } from "@/lib/lazy-component"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

// Stats is the heaviest tab to render and the least visited: split it out.
const StatsTab = createLazyComponent(
  async () => (await import("@/features/users/components/profile/tabs/stats-tab")).StatsTab,
)
const routeApi = getRouteApi("/_authed/users/$username")
const styles = stylex.create({
  tabs: {
    gap: "1.5rem",
    minWidth: 0,
  },
  tabList: {
    boxShadow: `inset 0 -1px 0 ${colors.border}`,
    justifyContent: "flex-start",
    scrollbarWidth: "none",
    overflowX: "auto",
    paddingBottom: { '[data-orientation="horizontal"]': "1px", default: null },
    paddingTop: { '[data-orientation="horizontal"]': 0, default: null },
    width: "100%",
  },
  tab: {
    flexGrow: 0,
    flexShrink: 0,
  },
  count: {
    borderRadius: radius.full,
    paddingInline: "0.4375rem",
    backgroundColor: `color-mix(in srgb, ${colors.foreground} 8%, transparent)`,
    color: colors.mutedForeground,
    fontFamily: font.mono,
    fontSize: "0.6875rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
    lineHeight: "1.125rem",
    marginInlineStart: "0.375rem",
  },
})

function TabCount({ count }: { count: number | undefined }) {
  if (count === undefined || count === 0) {
    return null
  }

  // Compact, so a prolific uploader's "12,480" doesn't widen the tab and push the next ones off
  // the strip.
  return (
    <span sx={styles.count}>
      {new Intl.NumberFormat(getLocale(), {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(count)}
    </span>
  )
}

export function ProfileTabs({
  profile,
  viewer,
}: {
  profile: UserProfile
  viewer: Session["user"]
}) {
  const { tab = "profile", page = 1 } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const commentCount = useCommentCount({ type: "USER", id: profile.id }, profile.commentCount)

  return (
    <Tabs
      onValueChange={(value: ProfileTab) => {
        void navigate({
          replace: true,
          resetScroll: false,
          search: { tab: value === "profile" ? undefined : value },
        })
      }}
      sx={styles.tabs}
      value={tab}
    >
      <TabsList sx={styles.tabList} variant="underline">
        <TabsTab sx={styles.tab} value="profile">
          {m.profile_tab_profile()}
        </TabsTab>
        <TabsTab sx={styles.tab} value="stats">
          {m.profile_tab_stats()}
        </TabsTab>
        <TabsTab sx={styles.tab} value="achievements">
          {m.profile_tab_achievements()}
          <TabCount count={profile.achievementCount} />
        </TabsTab>
        <TabsTab sx={styles.tab} value="uploads">
          {m.profile_tab_uploads()}
          <TabCount count={profile.uploadCount} />
        </TabsTab>
        <TabsTab sx={styles.tab} value="lists">
          {m.profile_tab_lists()}
          <TabCount count={profile.listCount} />
        </TabsTab>
        <TabsTab sx={styles.tab} value="comments">
          {m.profile_tab_comments()}
          <TabCount count={commentCount} />
        </TabsTab>
        <TabsTab sx={styles.tab} value="reviews">
          {m.profile_tab_reviews()}
        </TabsTab>
      </TabsList>
      <TabsPanel value="profile">
        <OverviewTab isOwner={viewer.id === profile.id} profile={profile} />
      </TabsPanel>
      <TabsPanel value="stats">
        <Suspense fallback={<StatsTabSkeleton />}>
          <StatsTab fallback={<StatsTabSkeleton />} profile={profile} />
        </Suspense>
      </TabsPanel>
      <TabsPanel value="achievements">
        <Suspense fallback={<AchievementsTabSkeleton />}>
          <AchievementsTab profile={profile} />
        </Suspense>
      </TabsPanel>
      <TabsPanel value="uploads">
        <Suspense fallback={<UploadsTabSkeleton page={page} total={profile.uploadCount} />}>
          <UploadsTab page={page} profile={profile} />
        </Suspense>
      </TabsPanel>
      <TabsPanel value="lists">
        <Suspense fallback={<ListsTabSkeleton page={page} total={profile.listCount} />}>
          <ListsTab isOwner={viewer.id === profile.id} page={page} profile={profile} />
        </Suspense>
      </TabsPanel>
      <TabsPanel value="comments">
        <CommentsTab profile={profile} />
      </TabsPanel>
      <TabsPanel value="reviews">
        <UserReviews isOwner={viewer.id === profile.id} userId={profile.id} />
      </TabsPanel>
    </Tabs>
  )
}
