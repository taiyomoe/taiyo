import { getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import { AppShell } from "@/components/shell/app-shell"
import { GroupPageContent } from "@/features/groups/components/group/group-page-content"
import { ProfileSkeleton } from "@/features/users/components/profile/profile-skeleton"

const routeApi = getRouteApi("/_authed/groups/$groupId")

export function GroupPage() {
  const { groupId } = routeApi.useParams()

  return (
    <AppShell overlayNavbar>
      <Suspense fallback={<ProfileSkeleton />}>
        <GroupPageContent groupId={groupId} />
      </Suspense>
    </AppShell>
  )
}
