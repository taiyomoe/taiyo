// StyleX only compiles the `sx` props of files that import it.
// oxlint-disable-next-line no-unused-vars
import * as stylex from "@stylexjs/stylex"
import { a11y } from "@taiyomoe/ui/styles/recipes"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useMemo } from "react"
import type { ChapterSource } from "@/features/uploads/lib/chapter-batch/sources"
import { SortablePageGrid } from "@/features/uploads/components/sortable-page-grid"
import { m } from "@/paraglide/messages"

export function PagesPreview({
  source,
  pageKeys,
  onChange,
}: {
  source: ChapterSource
  pageKeys: string[]
  onChange: (pageKeys: string[]) => void
}) {
  const { data } = useQuery({
    queryKey: ["chapter-batch", "pages", source.key],
    queryFn: () => source.open(),
    gcTime: 0,
    staleTime: Number.POSITIVE_INFINITY,
  })
  const urls = useMemo(
    () =>
      new Map(
        [...(data ?? new Map<string, Blob>())].map(([key, blob]) => [
          key,
          URL.createObjectURL(blob),
        ]),
      ),
    [data],
  )

  useEffect(
    () => () => {
      for (const url of urls.values()) {
        URL.revokeObjectURL(url)
      }
    },
    [urls],
  )

  // While the archive opens, the grid is already drawn with a blank tile per page, so the dialog
  // opens at its final size instead of growing from one line of text to the full grid.
  if (data === undefined) {
    return (
      <div aria-busy>
        <p sx={a11y.srOnly}>{m.upload_pages_loading()}</p>
        <SortablePageGrid
          disabled
          onReorder={onChange}
          pages={pageKeys.map((key) => ({ key, url: null }))}
        />
      </div>
    )
  }

  return (
    <SortablePageGrid
      onRemove={(key) => {
        onChange(pageKeys.filter((item) => item !== key))
      }}
      onReorder={onChange}
      pages={pageKeys.map((key) => ({ key, url: urls.get(key) ?? null }))}
    />
  )
}
