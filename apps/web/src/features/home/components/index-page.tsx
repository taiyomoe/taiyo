import { HomePage } from "@/features/home/components/home-page"
import { LandingPage } from "@/features/landing/components/landing-page"
import { useOptionalSession } from "@/lib/session"

export function IndexPage() {
  return useOptionalSession() === null ? <LandingPage /> : <HomePage />
}
