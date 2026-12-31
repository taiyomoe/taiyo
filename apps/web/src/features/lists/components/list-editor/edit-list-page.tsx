import { CatchBoundary, getRouteApi } from "@tanstack/react-router"
import { Suspense } from "react"
import { EditListForm } from "@/features/lists/components/list-editor/edit-list-form"
import {
  ListEditorShell,
  ListEditorSkeleton,
} from "@/features/lists/components/list-editor/list-editor-shell"
import { ListError } from "@/features/lists/components/list-page/list-error"
import { useSession } from "@/lib/session"
import { m } from "@/paraglide/messages"

const routeApi = getRouteApi("/_authed/lists/$listId_/edit")

export function EditListPage() {
  const session = useSession()
  const { listId } = routeApi.useParams()

  return (
    <ListEditorShell title={m.list_editor_edit_title()}>
      <CatchBoundary errorComponent={ListError} getResetKey={() => listId}>
        <Suspense fallback={<ListEditorSkeleton />}>
          <EditListForm listId={listId} user={session.user} />
        </Suspense>
      </CatchBoundary>
    </ListEditorShell>
  )
}

/** The route's pending state: the page's frame around its own skeleton, so the form fills in. */
export function EditListPagePending() {
  return (
    <ListEditorShell title={m.list_editor_edit_title()}>
      <ListEditorSkeleton />
    </ListEditorShell>
  )
}
