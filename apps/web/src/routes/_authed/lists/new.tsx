import { createFileRoute } from "@tanstack/react-router"
import {
  NewListPage,
  NewListPagePending,
} from "@/features/lists/components/list-editor/new-list-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/lists/new")({
  head: () => ({ meta: [{ title: m.list_editor_new_title() }] }),
  component: NewListPage,
  pendingComponent: NewListPagePending,
})
