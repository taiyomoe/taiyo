import { Field, FieldDescription, FieldLabel } from "@taiyomoe/ui/components/ui/field"
import type { GridPage } from "@/features/uploads/components/sortable-page"
import { VisuallyHidden } from "@/features/catalog/components/shared/catalog-table"
import { SortablePageGrid } from "@/features/uploads/components/sortable-page-grid"
import { m } from "@/paraglide/messages"

/**
 * The pages of the chapter, to reorder. While they load, as many blank tiles as the chapter has
 * pages hold their place, so the dialog doesn't grow from a line of text to the grid.
 */
export function ChapterPagesField({
  pages,
  loading,
  onReorder,
}: {
  pages: GridPage[]
  loading: boolean
  onReorder: (keys: string[]) => void
}) {
  return (
    <Field>
      <FieldLabel>{m.upload_pages()}</FieldLabel>
      <FieldDescription>{m.group_chapter_pages_hint()}</FieldDescription>
      <div aria-busy={loading || undefined}>
        {loading ? <VisuallyHidden>{m.upload_pages_loading()}</VisuallyHidden> : null}
        <SortablePageGrid disabled={loading} onReorder={onReorder} pages={pages} />
      </div>
    </Field>
  )
}
