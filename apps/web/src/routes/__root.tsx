import type { QueryClient } from "@tanstack/react-query"
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url"
import ptSerifLatinBold from "@fontsource/pt-serif/files/pt-serif-latin-700-normal.woff2?url"
import ptSerifLatinExtBold from "@fontsource/pt-serif/files/pt-serif-latin-ext-700-normal.woff2?url"
import { readSidebarCookies } from "@taiyomoe/ui/components/ui/sidebar"
import { ToastProvider } from "@taiyomoe/ui/components/ui/toast"
import { TooltipProvider } from "@taiyomoe/ui/components/ui/tooltip"
import { sceneChrome } from "@taiyomoe/ui/styles/scene.stylex"
import { themeChrome } from "@taiyomoe/ui/styles/themes"
import { TanStackDevtools } from "@tanstack/react-devtools"
import { HotkeysProvider, detectPlatform } from "@tanstack/react-hotkeys"
import { hotkeysDevtoolsPlugin } from "@tanstack/react-hotkeys-devtools"
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools"
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useMatches,
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import { createIsomorphicFn } from "@tanstack/react-start"
import { getCookies, getRequestHeader } from "@tanstack/react-start/server"
import { fromEntries, map, pipe } from "remeda"
import { env } from "@/env/client"
import { UMAMI_PROXY_PATH } from "@/features/analytics/lib/umami"
import { AuthRedirectError } from "@/features/auth/components/auth-redirect-error"
import { CommandPaletteProvider } from "@/features/command-palette/components/command-palette-provider"
import { NotificationStream } from "@/features/notifications/components/notification-stream"
import { siteOgMeta } from "@/features/og/lib/og-meta"
import { appHotkeys } from "@/lib/app-hotkeys"
import { SessionContext, sessionQueryOptions, useOptionalSession } from "@/lib/session"
import {
  THEME_COOKIE,
  ThemeContext,
  type ThemePreference,
  systemThemeScript,
  themeClassName,
  useThemeState,
} from "@/lib/theme"
import { readTimeZone, useSyncTimeZoneCookie } from "@/lib/time-zone"
import { getLocale } from "@/paraglide/runtime"
import appCss from "../styles.css?url"

const readCookies = createIsomorphicFn()
  .server(() => getCookies())
  .client(() =>
    pipe(
      document.cookie.split("; "),
      map((cookie): [string, string | undefined] => {
        const [name = "", value] = cookie.split("=")

        return [name, value]
      }),
      fromEntries(),
    ),
  )
const getPlatform = createIsomorphicFn()
  .server(() => detectPlatform(getRequestHeader("user-agent")))
  .client(() => detectPlatform())

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ context }) => {
    const cookies = readCookies()
    const theme = cookies[THEME_COOKIE]
    const themePreference: ThemePreference =
      theme === "light" || theme === "system" ? theme : "dark"
    // For the loaders: this runs on every navigation, so it follows the cached session.
    const session = await context.queryClient.query(sessionQueryOptions)

    return {
      session,
      sidebarPrefs: readSidebarCookies(cookies),
      themePreference,
      timeZone: readTimeZone(cookies),
    }
  },
  head: ({ matches }) => ({
    meta: [
      { charSet: "utf-8" },
      // `viewport-fit=cover` lets the pages reach under a notch and the home indicator, so every
      // `env(safe-area-inset-*)` holds the real inset instead of 0: the fixed bars, sheets,
      // toasts and the reader pad themselves with it.
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Taiyō" },
      { name: "description", content: "Read, track, and organize the manga you love." },
      { name: "apple-mobile-web-app-title", content: "Taiyō" },
      ...siteOgMeta(matches.map((match) => match.routeId)),
    ],
    links: [
      {
        rel: "preload",
        href: interLatin,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: ptSerifLatinBold,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: ptSerifLatinExtBold,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "stylesheet", href: appCss },
      ...(import.meta.env.DEV ? [{ rel: "stylesheet", href: "/virtual:stylex.css" }] : []),
      { rel: "icon", type: "image/png", href: "/favicon-96x96.png", sizes: "96x96" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
    scripts: [
      ...(import.meta.env.DEV ? [{ type: "module", src: "/@id/virtual:stylex:runtime" }] : []),
      ...(env.VITE_UMAMI_WEBSITE_ID === undefined
        ? []
        : [
            {
              src: `${UMAMI_PROXY_PATH}/s.js`,
              defer: true,
              "data-website-id": env.VITE_UMAMI_WEBSITE_ID,
              // The reader rewrites `?page=` on every page turn: only a new path is a new view.
              "data-exclude-search": "true",
            },
          ]),
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
})

function RootComponent() {
  const session = useOptionalSession()
  const { timeZone } = Route.useRouteContext()

  useSyncTimeZoneCookie(timeZone)

  return (
    <SessionContext value={session}>
      {/* One provider for the whole app, so tooltips form a group: once one is open, the next
          shows at once and without its animation (`data-instant`), instead of each waiting out
          its delay again. */}
      <TooltipProvider>
        <ToastProvider>
          <CommandPaletteProvider>
            {session === null ? null : <NotificationStream key={session.user.id} />}
            <Outlet />
          </CommandPaletteProvider>
        </ToastProvider>
      </TooltipProvider>
      {/* After the provider: React runs a child's effects before its parent's, so a toast shown
          on mount from inside would be added before the provider listens, and never appear. */}
      <AuthRedirectError />
    </SessionContext>
  )
}

// The landing (signed out), the auth screens and the legal pages paint the night scene whatever
// the theme, so the browser chrome takes its colour there.
const SCENE_ROUTES = new Set(["/auth", "/dmca", "/privacy", "/terms"])

/**
 * The `theme-color` the browser tints its chrome with (Android's status bar, an installed app's
 * title bar). Rendered here rather than in `head()`, so it follows a theme switch at once: the
 * scene colour on scene pages, the app background of the chosen theme elsewhere, and one per
 * colour scheme when the theme follows the system.
 */
function ThemeColor({ dark, preference }: { dark: boolean; preference: ThemePreference }) {
  const { session } = Route.useRouteContext()
  const scene = useMatches({
    select: (matches) =>
      matches.some(
        ({ routeId }) => SCENE_ROUTES.has(routeId) || (routeId === "/" && session === null),
      ),
  })

  if (scene) {
    return <meta content={sceneChrome.themeColor} name="theme-color" />
  }

  if (preference === "system") {
    return (
      <>
        <meta
          content={themeChrome.light}
          media="(prefers-color-scheme: light)"
          name="theme-color"
        />
        <meta content={themeChrome.dark} media="(prefers-color-scheme: dark)" name="theme-color" />
      </>
    )
  }

  return <meta content={dark ? themeChrome.dark : themeChrome.light} name="theme-color" />
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const { themePreference } = Route.useRouteContext()
  const theme = useThemeState(themePreference)

  return (
    <html className={themeClassName(theme.dark)} lang={getLocale()} suppressHydrationWarning>
      <head>
        {theme.preference === "system" ? (
          <script dangerouslySetInnerHTML={{ __html: systemThemeScript }} />
        ) : null}
        <HeadContent />
        <ThemeColor dark={theme.dark} preference={theme.preference} />
      </head>
      <body>
        <HotkeysProvider appHotkeys={appHotkeys} defaultOptions={{ platform: getPlatform() }}>
          <ThemeContext value={theme}>{children}</ThemeContext>
        </HotkeysProvider>
        <TanStackDevtools
          config={{ position: "bottom-right" }}
          plugins={[
            { name: "Tanstack Router", render: <TanStackRouterDevtoolsPanel /> },
            { name: "Tanstack Query", render: <ReactQueryDevtoolsPanel /> },
            hotkeysDevtoolsPlugin(),
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
