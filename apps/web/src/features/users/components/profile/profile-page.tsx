import { getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import { AppShell } from "@/components/shell/app-shell"
import { ProfileContent } from "@/features/users/components/profile/profile-content"
import { ProfileSkeleton } from "@/features/users/components/profile/profile-skeleton"

const routeApi = getRouteApi("/_authed/users/$username")

export function ProfilePage() {
  const { username } = routeApi.useParams()

  return (
    <AppShell overlayNavbar>
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent key={username.toLowerCase()} username={username} />
      </Suspense>
    </AppShell>
  )
}

/** The route's pending state: the page's own skeleton, in the same shell, so the profile fills in. */
export function ProfilePagePending() {
  return (
    <AppShell overlayNavbar>
      <ProfileSkeleton />
    </AppShell>
  )
}
