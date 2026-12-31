import { ListEditor } from "@/features/lists/components/list-editor/list-editor"
import {
  ListEditorShell,
  ListEditorSkeleton,
} from "@/features/lists/components/list-editor/list-editor-shell"
import { m } from "@/paraglide/messages"

export function NewListPage() {
  return (
    <ListEditorShell title={m.list_editor_new_title()}>
      <ListEditor canDelete={false} list={null} owned />
    </ListEditorShell>
  )
}

/** The route's pending state: the editor's frame around its skeleton. */
export function NewListPagePending() {
  return (
    <ListEditorShell title={m.list_editor_new_title()}>
      <ListEditorSkeleton />
    </ListEditorShell>
  )
}
