import * as stylex from "@stylexjs/stylex"
import { ClipboardIllustration } from "@taiyomoe/ui/components/illustrations"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@taiyomoe/ui/components/ui/empty"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { stale } from "@taiyomoe/ui/styles/recipes"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { useDeferredValue } from "react"
import { range } from "remeda"
import { PagePagination } from "@/components/pagination/page-pagination"
import { TOP_LISTS_PER_PAGE, topListsQueryOptions } from "@/features/lists/api/lists"
import { listsPageStyles } from "@/features/lists/components/lists-page/lists-page-styles"
import { TopListRow, TopListRowSkeleton } from "@/features/lists/components/lists-page/top-list-row"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  // The heading's line, a text skeleton in the heading's own type, so the rows below start where
  // they will stay.
  skeletonTitle: {
    width: "7rem",
  },
})

export function TopListsSection({ page: requestedPage }: { page: number }) {
  const navigate = useNavigate({ from: "/lists/" })
  const contentRatings = useDeferredValue(useSettings().contentRating)
  // Paging keeps the current rows until the next page is ready, instead of collapsing the whole
  // section to the skeleton on every click. The ranks follow the page that is on screen.
  const page = useDeferredValue(requestedPage)
  const isStale = page !== requestedPage
  const { data } = useSuspenseQuery(topListsQueryOptions(page, contentRatings))
  const pageCount = Math.ceil(data.meta.total / TOP_LISTS_PER_PAGE)
  const toSearch = (target: number) => ({ page: target === 1 ? undefined : target })

  return (
    <section sx={listsPageStyles.section}>
      <div sx={listsPageStyles.sectionHeader}>
        <h2 sx={listsPageStyles.sectionTitle}>{m.lists_top_title()}</h2>
      </div>
      {data.data.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <ClipboardIllustration />
            </EmptyMedia>
            <EmptyTitle>{m.lists_top_empty_title()}</EmptyTitle>
            <EmptyDescription>{m.lists_top_empty_description()}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ol aria-busy={isStale} sx={[listsPageStyles.rows, stale.base, isStale && stale.dimmed]}>
          {data.data.map((list, index) => (
            <TopListRow
              key={list.id}
              list={list}
              rank={(page - 1) * TOP_LISTS_PER_PAGE + index + 1}
            />
          ))}
        </ol>
      )}
      <PagePagination
        onJump={(target) => {
          void navigate({ search: toSearch(target) })
        }}
        page={requestedPage}
        pageCount={pageCount}
        renderLink={(target) => <Link search={toSearch(target)} to="/lists" />}
      />
    </section>
  )
}

export function TopListsSkeleton() {
  return (
    <section sx={listsPageStyles.section}>
      <div sx={listsPageStyles.sectionHeader}>
        <Skeleton sx={[listsPageStyles.sectionTitle, styles.skeletonTitle]} text />
      </div>
      <ol sx={listsPageStyles.rows}>
        {range(0, TOP_LISTS_PER_PAGE).map((index) => (
          <TopListRowSkeleton key={index} />
        ))}
      </ol>
    </section>
  )
}
