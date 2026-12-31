import * as stylex from "@stylexjs/stylex"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { useDeferredValue } from "react"
import {
  mediaChapterFacetsQueryOptions,
  mediaChaptersQueryOptions,
} from "@/features/chapters/api/chapters"
import { useSetChapterRead } from "@/features/chapters/api/read-markers"
import { UpcomingChapters } from "@/features/chapters/components/upcoming-chapters"
import { ChaptersToolbar } from "@/features/media/components/media-chapters/chapters-toolbar"
import { MediaChapterList } from "@/features/media/components/media-chapters/media-chapter-list"
import { VolumeRail } from "@/features/media/components/media-chapters/volume-rail"
import { NO_VOLUME, getVolumeName } from "@/features/media/lib/chapter-volumes"
import { CHAPTERS_PER_PAGE } from "@/features/media/lib/media-page"
import { ContentFilterEmpty } from "@/features/settings/components/content-filter"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const routeApi = getRouteApi("/_authed/media/$mediaId")
const styles = stylex.create({
  root: {
    gap: "1rem",
    display: "flex",
    flexDirection: "column",
  },
  body: {
    gap: "1.25rem",
    alignItems: "start",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
  },
  bodyWithRail: {
    gridTemplateColumns: { [breakpoints.xl]: "15rem minmax(0, 1fr)", default: "minmax(0, 1fr)" },
  },
})

type ChapterSearch = ReturnType<typeof routeApi.useSearch>

export function MediaChapters({ mediaId }: { mediaId: string }) {
  const search = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const contentRatings = useDeferredValue(useSettings().contentRating)
  const sort = search.sort ?? "newest"
  const page = search.page ?? 1
  const unread = search.unread === true
  const filters = { contentRatings, language: search.lang }
  const facets = useQuery({
    ...mediaChapterFacetsQueryOptions(mediaId, filters),
    placeholderData: keepPreviousData,
  })
  const chapters = useQuery({
    ...mediaChaptersQueryOptions(mediaId, {
      ...filters,
      page,
      perPage: CHAPTERS_PER_PAGE,
      sort,
      volume: search.volume,
      search: search.q,
      unread,
    }),
    placeholderData: keepPreviousData,
  })
  const setRead = useSetChapterRead(mediaId)
  const update = (patch: Partial<ChapterSearch>) => {
    void navigate({
      replace: true,
      resetScroll: false,
      search: (previous) => ({ ...previous, page: undefined, ...patch }),
    })
  }
  const filtered =
    search.lang !== undefined || search.volume !== undefined || search.q !== undefined || unread
  const languages = facets.data?.languages ?? []
  const upcoming = <UpcomingChapters mediaId={mediaId} />
  const hasVolumes = facets.data?.volumes.some(({ volume }) => volume !== null) === true
  // As many placeholder rows as the page will hold: the facets know how many chapters there
  // are, unless a filter the facets do not count (volume, search, unread) narrows them.
  const facetTotal =
    search.volume === undefined && search.q === undefined && !unread
      ? facets.data?.total
      : undefined
  const skeletonCount =
    facetTotal === undefined
      ? CHAPTERS_PER_PAGE
      : Math.min(Math.max(facetTotal - (page - 1) * CHAPTERS_PER_PAGE, 1), CHAPTERS_PER_PAGE)

  if (facets.data?.total === 0 && search.lang === undefined) {
    return (
      <div sx={styles.root}>
        {upcoming}
        <ContentFilterEmpty
          description={m.media_chapters_none_description()}
          title={m.media_chapters_none_title()}
        />
      </div>
    )
  }

  return (
    <div sx={styles.root}>
      {upcoming}
      <ChaptersToolbar
        mediaId={mediaId}
        language={search.lang}
        languages={languages}
        onLanguageChange={(lang) => {
          update({ lang })
        }}
        onSearch={(q) => {
          update({ q })
        }}
        onSortChange={(value) => {
          update({ sort: value === "newest" ? undefined : value })
        }}
        onUnreadChange={(checked) => {
          update({ unread: checked ? true : undefined })
        }}
        query={search.q}
        sort={sort}
        unread={unread}
      />
      <div sx={[styles.body, hasVolumes && styles.bodyWithRail]}>
        {hasVolumes && facets.data !== undefined ? (
          <VolumeRail
            facets={facets.data}
            onSelect={(volume) => {
              update({ volume })
            }}
            selected={search.volume}
          />
        ) : null}
        {/* The volume rail comes from the facets and narrows the list beside it when it
            appears, so the rows wait for the facets too instead of rewrapping under the reader. */}
        <MediaChapterList
          chapters={facets.isPending ? undefined : chapters.data?.data}
          filtered={filtered}
          onClear={() => {
            update({ lang: undefined, q: undefined, unread: undefined, volume: undefined })
          }}
          onToggleRead={(chapter, read) => {
            setRead.mutate({ chapter, read })
          }}
          page={page}
          skeletonCount={skeletonCount}
          stale={chapters.isPlaceholderData}
          title={
            search.volume === undefined
              ? m.media_chapters_all()
              : getVolumeName(search.volume === NO_VOLUME ? null : search.volume)
          }
          total={chapters.data?.meta.total ?? 0}
        />
      </div>
    </div>
  )
}
