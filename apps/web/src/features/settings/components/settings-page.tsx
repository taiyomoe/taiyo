import type { IconProps } from "@taiyomoe/ui/components/icons"
import type { ReactElement } from "react"
import * as stylex from "@stylexjs/stylex"
import {
  Bell,
  Book,
  ExternalLink,
  Eye,
  Shield,
  Sliders,
  User,
  UserCheck,
} from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@taiyomoe/ui/components/ui/tabs"
import { sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, font } from "@taiyomoe/ui/styles/tokens.stylex"
import { noop, useQueryClient } from "@tanstack/react-query"
import { getRouteApi, Link } from "@tanstack/react-router"
import { Suspense, useEffect } from "react"
import { pageFrame } from "@/components/layout/page-frame"
import { AppShell } from "@/components/shell/app-shell"
import { myAccountsQueryOptions, mySessionsQueryOptions } from "@/features/settings/api/account"
import { AccountSettings } from "@/features/settings/components/account/account-settings"
import { NotificationSettings } from "@/features/settings/components/notifications/notification-settings"
import { PreferencesSettings } from "@/features/settings/components/preferences/preferences-settings"
import { PrivacySettings } from "@/features/settings/components/privacy/privacy-settings"
import { ProfileSettings } from "@/features/settings/components/profile/profile-settings"
import { SettingsTabSkeleton } from "@/features/settings/components/settings-skeleton"
import { SETTINGS_TABS, type SettingsTab } from "@/features/settings/lib/settings-tabs"
import { createLazyComponent } from "@/lib/lazy-component"
import { useSession } from "@/lib/session"
import { m } from "@/paraglide/messages"

const SecuritySettings = createLazyComponent(
  async () =>
    (await import("@/features/settings/components/security/security-settings")).SecuritySettings,
)
const ReaderSettings = createLazyComponent(
  async () =>
    (await import("@/features/settings/components/reader/reader-settings")).ReaderSettings,
)
const TABS = {
  profile: { label: m.user_settings_tab_profile, icon: User },
  account: { label: m.user_settings_tab_account, icon: UserCheck },
  security: { label: m.user_settings_tab_security, icon: Shield },
  preferences: { label: m.user_settings_tab_preferences, icon: Sliders },
  reader: { label: m.user_settings_tab_reader, icon: Book },
  notifications: { label: m.user_settings_tab_notifications, icon: Bell },
  privacy: { label: m.user_settings_tab_privacy, icon: Eye },
} satisfies Record<SettingsTab, { label: () => string; icon: (props: IconProps) => ReactElement }>
const routeApi = getRouteApi("/_authed/settings")
const styles = stylex.create({
  page: {
    gap: "1.75rem",
    display: "flex",
    flexDirection: "column",
    paddingBottom: "4rem",
    paddingTop: { default: "1.5rem", [breakpoints.md]: "2.5rem" },
  },
  header: {
    gap: "1rem",
    alignItems: "flex-end",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  heading: {
    gap: "0.375rem",
    display: "flex",
    flexDirection: "column",
  },
  title: {
    margin: 0,
    fontFamily: sceneFont.display,
    fontSize: { default: "1.75rem", [breakpoints.md]: "2.25rem" },
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
  },
  subtitle: {
    margin: 0,
    color: colors.mutedForeground,
    fontSize: "0.9375rem",
  },
  tabs: {
    gap: "1.5rem",
    minWidth: 0,
  },
  tabList: {
    boxShadow: `inset 0 -1px 0 ${colors.border}`,
    justifyContent: "flex-start",
    scrollbarWidth: "none",
    overflowX: "auto",
    // A swipe that reaches either end of the tabs stays in the strip instead of turning into the
    // browser's back or forward gesture.
    overscrollBehaviorX: "contain",
    paddingBottom: { '[data-orientation="horizontal"]': "1px", default: null },
    paddingTop: { '[data-orientation="horizontal"]': 0, default: null },
    width: "100%",
  },
  tab: {
    flexGrow: 0,
    flexShrink: 0,
  },
})
// Each tab's loading state has one card per section the tab shows, so the page is already close to
// its final height when the sections arrive, instead of growing from one short block.
const PROFILE_FALLBACK = (
  <SettingsTabSkeleton
    sections={[{ media: true, rows: 1 }, { rows: 3, footer: true }, { rows: 1 }]}
  />
)
const SECURITY_FALLBACK = (
  <SettingsTabSkeleton
    sections={[
      { rows: 2, footer: true },
      { rows: 0, footer: true },
      { rows: 1, footer: true },
    ]}
  />
)
const READER_FALLBACK = <SettingsTabSkeleton sections={[{ rows: 6, footer: true }]} />

/**
 * Starts loading the accounts and sessions the security tab needs while its code downloads, so the
 * tab can render every section at once instead of growing as each request lands.
 */
function PrefetchSecurity() {
  const queryClient = useQueryClient()

  useEffect(() => {
    void queryClient.query(myAccountsQueryOptions).catch(noop)
    void queryClient.query(mySessionsQueryOptions).catch(noop)
  }, [queryClient])

  return null
}

export function SettingsPage() {
  const session = useSession()
  const { tab = "profile" } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  return (
    <AppShell>
      <div sx={[pageFrame.frame, styles.page]}>
        <header sx={styles.header}>
          <div sx={styles.heading}>
            <h1 sx={styles.title}>{m.user_settings_title()}</h1>
            <p sx={styles.subtitle}>{m.user_settings_subtitle()}</p>
          </div>
          <Button
            render={
              <Link params={{ username: session.user.username ?? "" }} to="/users/$username" />
            }
            variant="outline"
          >
            {m.user_settings_view_profile()}
            <ExternalLink />
          </Button>
        </header>
        <Tabs
          onValueChange={(value: SettingsTab) => {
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
            {SETTINGS_TABS.map((value) => {
              const { label, icon: Icon } = TABS[value]

              return (
                <TabsTab key={value} sx={styles.tab} value={value}>
                  <Icon size={16} />
                  {label()}
                </TabsTab>
              )
            })}
          </TabsList>
          <TabsPanel value="profile">
            <Suspense fallback={PROFILE_FALLBACK}>
              <ProfileSettings user={session.user} />
            </Suspense>
          </TabsPanel>
          <TabsPanel value="account">
            <AccountSettings key={session.user.username} user={session.user} />
          </TabsPanel>
          <TabsPanel value="security">
            <PrefetchSecurity />
            <Suspense fallback={SECURITY_FALLBACK}>
              <SecuritySettings fallback={SECURITY_FALLBACK} session={session} />
            </Suspense>
          </TabsPanel>
          <TabsPanel value="preferences">
            <PreferencesSettings />
          </TabsPanel>
          <TabsPanel value="reader">
            <Suspense fallback={READER_FALLBACK}>
              <ReaderSettings fallback={READER_FALLBACK} />
            </Suspense>
          </TabsPanel>
          <TabsPanel value="notifications">
            <NotificationSettings />
          </TabsPanel>
          <TabsPanel value="privacy">
            <PrivacySettings />
          </TabsPanel>
        </Tabs>
      </div>
    </AppShell>
  )
}
