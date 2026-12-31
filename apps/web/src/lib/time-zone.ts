import { useRouteContext } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { useClientValue } from "@/hooks/use-client-value"

/**
 * The viewer's IANA time zone, kept in a cookie so the server renders local times (the dashboard
 * greeting, the day headings of `/notifications`) as the browser will. Without it the server
 * knows no time zone, so those parts waited for hydration and then changed under the reader.
 */
const TIME_ZONE_COOKIE = "tz"
const ONE_YEAR = 1000 * 60 * 60 * 24 * 365

/** The time zone in a request's cookies, or null when it is missing or not a zone `Intl` knows. */
export const readTimeZone = (cookies: Record<string, string | undefined>) => {
  const raw = cookies[TIME_ZONE_COOKIE]

  if (raw === undefined || raw === "") {
    return null
  }

  // The browser's cookie string is still encoded; a malformed escape or an unknown zone throws.
  try {
    const value = decodeURIComponent(raw)

    return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone
  } catch {
    return null
  }
}

const browserTimeZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone

/**
 * Writes the browser's time zone to the cookie when it differs, once per load: on a first visit,
 * after travel, or after a clock change. The page already rendered keeps the zone it rendered
 * with; the next request uses the new one.
 */
export function useSyncTimeZoneCookie(current: string | null) {
  useEffect(() => {
    const zone = browserTimeZone()

    if (zone !== current && typeof cookieStore !== "undefined") {
      void cookieStore.set({
        expires: Date.now() + ONE_YEAR,
        name: TIME_ZONE_COOKIE,
        path: "/",
        value: zone,
      })
    }
  }, [current])
}

/**
 * The time zone to render local times in. The server and the first client render agree on the
 * cookie's zone. With no cookie yet, it is null until hydration, then the browser's, so callers
 * render a zone-free fallback first, as they did before the cookie.
 */
export function useTimeZone() {
  const { timeZone } = useRouteContext({ from: "__root__" })
  const hydrated = useClientValue(browserTimeZone)

  return timeZone ?? hydrated
}

/**
 * The time a component first rendered, to place local times against. It doesn't tick: a page
 * left open past midnight keeps its headings until the next render that remounts it.
 */
export function useRenderTime() {
  const [now] = useState(Date.now)

  return now
}

const partsFormats = new Map<string, Intl.DateTimeFormat>()

/** The calendar day and the hour of an instant, in a time zone. */
export const zonedParts = (date: Date | number, timeZone: string) => {
  let format = partsFormats.get(timeZone)

  if (format === undefined) {
    format = new Intl.DateTimeFormat("en-US", {
      day: "numeric",
      hour: "numeric",
      hourCycle: "h23",
      month: "numeric",
      timeZone,
      year: "numeric",
    })
    partsFormats.set(timeZone, format)
  }

  const parts = Object.fromEntries(
    format.formatToParts(date).map(({ type, value }) => [type, Number(value)]),
  )

  return {
    year: parts.year ?? 0,
    month: parts.month ?? 1,
    day: parts.day ?? 1,
    hour: parts.hour ?? 0,
  }
}
