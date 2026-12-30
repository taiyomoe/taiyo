import { DefaultPendingComponent } from "@/components/boundaries/default-pending-component"
import { ClosureNotice } from "@/features/home/components/closure-notice/closure-notice"
import { HomePage } from "@/features/home/components/home-page"
import { LandingPage } from "@/features/landing/components/landing-page"
import { useOptionalSession } from "@/lib/session"

export function IndexPage() {
  return (
    <>
      {useOptionalSession() === null ? <LandingPage /> : <HomePage />}
      <ClosureNotice />
    </>
  )
}

/**
 * The route's pending state. The home page reads every section inside its own `Suspense`, so it
 * is its own skeleton: the shell with the overlaid navbar, and each section's placeholder. The
 * landing keeps the router's fallback.
 */
export function IndexPagePending() {
  return useOptionalSession() === null ? <DefaultPendingComponent /> : <HomePage />
}
