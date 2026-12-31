import { getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import { AppShell } from "@/components/shell/app-shell"
import { GroupPageContent } from "@/features/groups/components/group/group-page-content"
import { GroupProfileSkeleton } from "@/features/groups/components/group/group-page-skeleton"

const routeApi = getRouteApi("/_authed/groups/$groupId")

export function GroupPage() {
  const { groupId } = routeApi.useParams()

  return (
    <AppShell overlayNavbar>
      <Suspense fallback={<GroupProfileSkeleton />}>
        <GroupPageContent groupId={groupId} />
      </Suspense>
    </AppShell>
  )
}
