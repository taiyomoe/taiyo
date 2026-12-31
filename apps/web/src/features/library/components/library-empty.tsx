import * as stylex from "@stylexjs/stylex"
import { BookOpen } from "@taiyomoe/ui/components/icons"
import { SearchIllustration, ShelfIllustration } from "@taiyomoe/ui/components/illustrations"
import { Button } from "@taiyomoe/ui/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@taiyomoe/ui/components/ui/empty"
import { Link } from "@tanstack/react-router"
import type { LibraryStatus } from "@/features/library/api/library"
import { LIBRARY_STATUS_LABELS } from "@/features/library/lib/library-statuses"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  empty: {
    paddingBlock: "4rem",
  },
  title: {
    overflowWrap: "anywhere",
  },
})

export function LibraryEmpty({
  status,
  query,
}: {
  status: LibraryStatus | undefined
  query: string
}) {
  if (query !== "") {
    return (
      <Empty sx={styles.empty}>
        <EmptyHeader>
          <EmptyMedia>
            <SearchIllustration />
          </EmptyMedia>
          <EmptyTitle sx={styles.title}>{m.library_empty_search_title({ query })}</EmptyTitle>
          <EmptyDescription>{m.library_empty_search_description()}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (status !== undefined) {
    return (
      <Empty sx={styles.empty}>
        <EmptyHeader>
          <EmptyMedia>
            <ShelfIllustration />
          </EmptyMedia>
          <EmptyTitle>
            {m.library_empty_status_title({ status: LIBRARY_STATUS_LABELS[status]() })}
          </EmptyTitle>
          <EmptyDescription>{m.library_empty_status_description()}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <Empty sx={styles.empty}>
      <EmptyHeader>
        <EmptyMedia>
          <ShelfIllustration />
        </EmptyMedia>
        <EmptyTitle>{m.library_empty_title()}</EmptyTitle>
        <EmptyDescription>{m.library_empty_description()}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link to="/titles" />}>
          <BookOpen />
          {m.library_empty_browse()}
        </Button>
      </EmptyContent>
    </Empty>
  )
}
