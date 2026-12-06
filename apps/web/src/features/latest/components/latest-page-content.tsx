import * as stylex from "@stylexjs/stylex"
import { stale } from "@taiyomoe/ui/styles/recipes"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, Navigate, useNavigate } from "@tanstack/react-router"
import { useDeferredValue } from "react"
import { range } from "remeda"
import { PagePagination } from "@/components/pagination/page-pagination"
import { latestMediaUpdatesQueryOptions } from "@/features/chapters/api/chapters"
import {
  LatestMediaCard,
  LatestMediaCardSkeleton,
} from "@/features/latest/components/latest-media-card"
import { LATEST_MEDIAS_PER_PAGE } from "@/features/latest/lib/pagination"
import { ContentFilterEmpty } from "@/features/settings/components/content-filter"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  content: {
    gap: "1.5rem",
    display: "flex",
    flexDirection: "column",
  },
  cards: {
    gap: "1rem",
    display: "flex",
    flexDirection: "column",
  },
})

export function LatestPageContent({ page }: { page: number }) {
  const contentRatings = useDeferredValue(useSettings().contentRating)
  // Paging keeps the current cards until the next page is ready, instead of collapsing the list to
  // the skeleton on every click.
  const deferredPage = useDeferredValue(page)
  const isStale = page !== deferredPage
  const { data } = useSuspenseQuery(
    latestMediaUpdatesQueryOptions(contentRatings, deferredPage, LATEST_MEDIAS_PER_PAGE),
  )
  const navigate = useNavigate()
  const pageCount = Math.ceil(data.meta.total / LATEST_MEDIAS_PER_PAGE)

  if (!isStale && page > Math.max(pageCount, 1)) {
    return (
      <Navigate replace search={{ page: pageCount > 1 ? pageCount : undefined }} to="/latest" />
    )
  }

  if (data.data.length === 0) {
    return (
      <ContentFilterEmpty
        description={m.latest_empty_description()}
        title={m.latest_empty_title()}
      />
    )
  }

  return (
    <div aria-busy={isStale} sx={[styles.content, stale.base, isStale && stale.dimmed]}>
      <div sx={styles.cards}>
        {data.data.map((media) => (
          <LatestMediaCard key={media.id} contentRatings={contentRatings} media={media} />
        ))}
      </div>
      <PagePagination
        renderLink={(target) => (
          <Link search={{ page: target === 1 ? undefined : target }} to="/latest" />
        )}
        onJump={(target) => {
          void navigate({ search: { page: target === 1 ? undefined : target }, to: "/latest" })
        }}
        page={page}
        pageCount={pageCount}
      />
    </div>
  )
}

/** As many placeholder cards as a page holds, so the pagination below does not jump. */
export function LatestPageContentSkeleton({ count = LATEST_MEDIAS_PER_PAGE }: { count?: number }) {
  return (
    <div sx={styles.cards}>
      {range(0, count).map((index) => (
        <LatestMediaCardSkeleton key={index} />
      ))}
    </div>
  )
}
