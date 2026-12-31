import { getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import { DashboardPage } from "@/components/layout/dashboard-page"
import { PageBodySkeleton, PageEyebrowSkeleton } from "@/components/layout/page-body-skeleton"
import { AppShell } from "@/components/shell/app-shell"
import { MediaEditForm } from "@/features/media-suggestions/components/media-edit/media-edit-form"
import { getPermissions } from "@/lib/permissions"
import { useSession } from "@/lib/session"
import { m } from "@/paraglide/messages"

const routeApi = getRouteApi("/_authed/media/$mediaId_/edit")

export function MediaEditPage() {
  const session = useSession()
  const { mediaId } = routeApi.useParams()

  return (
    <AppShell>
      <Suspense fallback={<MediaEditSkeleton />}>
        <MediaEditForm mediaId={mediaId} user={session.user} />
      </Suspense>
    </AppShell>
  )
}

/** The route's pending state: the page's own skeleton, in the same shell, so the form fills in. */
export function MediaEditPagePending() {
  return (
    <AppShell>
      <MediaEditSkeleton />
    </AppShell>
  )
}

function MediaEditSkeleton() {
  const session = useSession()
  const direct = getPermissions(session.user)("media.update")

  return (
    <DashboardPage
      eyebrow={<PageEyebrowSkeleton />}
      subtitle={direct ? m.media_edit_direct_subtitle() : m.media_edit_suggest_subtitle()}
      title={direct ? m.media_edit_direct_title() : m.media_edit_suggest_title()}
    >
      <PageBodySkeleton blocks={["22rem", "14rem", "14rem"]} />
    </DashboardPage>
  )
}
