import { getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import { AppShell } from "@/components/shell/app-shell"
import { MediaPageContent } from "@/features/media/components/media-page/media-page-content"
import { MediaPageSkeleton } from "@/features/media/components/media-page/media-page-skeleton"
import { getPermissions } from "@/lib/permissions"
import { useSession } from "@/lib/session"

const routeApi = getRouteApi("/_authed/media/$mediaId")

export function MediaPage() {
  const { user } = useSession()
  const { mediaId } = routeApi.useParams()

  return (
    <AppShell overlayNavbar>
      <Suspense fallback={<MediaPageSkeleton />}>
        <MediaPageContent canEdit={getPermissions(user)("media.update")} mediaId={mediaId} />
      </Suspense>
    </AppShell>
  )
}

/** The route's pending state: the page's own skeleton, in the same shell, so the title fills in. */
export function MediaPagePending() {
  return (
    <AppShell overlayNavbar>
      <MediaPageSkeleton />
    </AppShell>
  )
}
