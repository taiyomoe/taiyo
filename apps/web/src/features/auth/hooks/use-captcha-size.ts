import { useSyncExternalStore } from "react"

// Turnstile's flexible widget never gets narrower than 300px. Below this width the auth column
// is narrower than that, and the widget would hang off the right edge of the screen. The same query
// is `captchaQueries.compact`, which reserves the widget's height before it loads: keep them in step.
const NARROW = "(width < 22.25rem)"
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(NARROW)

  query.addEventListener("change", onChange)

  return () => {
    query.removeEventListener("change", onChange)
  }
}
const getSize = () => (window.matchMedia(NARROW).matches ? "compact" : "flexible")
const getServerSize = () => "flexible" as const

/** The Turnstile size that fits the auth column: flexible, or compact on the narrowest phones. */
export const useCaptchaSize = (): "compact" | "flexible" =>
  useSyncExternalStore(subscribe, getSize, getServerSize)
