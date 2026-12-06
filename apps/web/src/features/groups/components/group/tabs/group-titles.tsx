import * as stylex from "@stylexjs/stylex"
import { ShelfIllustration } from "@taiyomoe/ui/components/illustrations"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { Tabs, TabsList, TabsTab } from "@taiyomoe/ui/components/ui/tabs"
import {
  breakpoints,
  colors,
  consts,
  font,
  motion,
  radius,
} from "@taiyomoe/ui/styles/tokens.stylex"
import { useSuspenseQuery } from "@tanstack/react-query"
import { getRouteApi, Link } from "@tanstack/react-router"
import { Suspense, useDeferredValue } from "react"
import { range } from "remeda"
import type { GroupMedia } from "@/features/groups/api/groups"
import type { GroupMediaSort } from "@/features/groups/lib/group-page"
import { PagePagination } from "@/components/pagination/page-pagination"
import { formatTimeAgo } from "@/components/time/format-time-ago"
import { formatNumber } from "@/features/dashboard/lib/format"
import { groupMediasQueryOptions } from "@/features/groups/api/groups"
import { groupStyles } from "@/features/groups/components/group/group-styles"
import { GroupTabEmpty } from "@/features/groups/components/group/tabs/group-tab-empty"
import { GROUP_MEDIA_SORTS, GROUP_TITLES_PER_PAGE } from "@/features/groups/lib/group-page"
import { Cover, CoverSkeleton } from "@/features/media/components/cover"
import { useNow } from "@/hooks/use-now"
import { isSingular } from "@/lib/plural"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const SORT_LABELS: Record<GroupMediaSort, () => string> = {
  recent: m.group_titles_sort_recent,
  chapters: m.group_titles_sort_chapters,
  title: m.group_titles_sort_title,
}
const routeApi = getRouteApi("/_authed/groups/$groupId")
const styles = stylex.create({
  grid: {
    margin: 0,
    padding: 0,
    listStyle: "none",
    columnGap: "1rem",
    display: "grid",
    gridTemplateColumns: {
      default: "repeat(2, minmax(0, 1fr))",
      [breakpoints.sm]: {
        default: "repeat(3, minmax(0, 1fr))",
        [breakpoints.xl]: "repeat(5, minmax(0, 1fr))",
      },
    },
    rowGap: "1.5rem",
  },
  card: {
    borderRadius: radius.lg,
    gap: "0.625rem",
    textDecoration: "none",
    color: colors.foreground,
    display: "flex",
    flexDirection: "column",
    outlineColor: colors.ring,
    outlineOffset: 4,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    // The card answers the press before the title opens. Under reduced motion the title's
    // hover tint alone answers it.
    transform: {
      default: null,
      ":active": { default: "scale(0.98)", [consts.reducedMotion]: null },
    },
    transitionDuration: motion.press,
    transitionProperty: "transform",
    transitionTimingFunction: motion.easeOut,
  },
  coverFrame: {
    position: "relative",
  },
  cover: {
    borderRadius: radius.lg,
    width: "100%",
  },
  // Both pills sit on a cover that is 9rem wide on a phone; a longer translation truncates
  // inside the cover instead of running past its edge.
  pill: {
    borderRadius: radius.full,
    overflow: "hidden",
    paddingBlock: "0.125rem",
    paddingInline: "0.5rem",
    backgroundColor: colors.primary,
    boxShadow: `0 1px 4px color-mix(in srgb, ${colors.shadow} 25%, transparent)`,
    color: colors.primaryForeground,
    fontFamily: font.mono,
    fontSize: "0.6875rem",
    fontWeight: 600,
    position: "absolute",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: "calc(100% - 1rem)",
  },
  byUs: {
    left: "0.5rem",
    top: "0.5rem",
  },
  latest: {
    bottom: "0.5rem",
    right: "0.5rem",
  },
  text: {
    gap: "0.125rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  // The clamp is apart from the title's type, so the placeholder lines can take the type alone.
  clamp: {
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
    display: "-webkit-box",
  },
  title: {
    color: {
      default: colors.foreground,
      ":is(a:hover *)": `color-mix(in srgb, ${colors.foreground} 72%, ${colors.background})`,
    },
    fontFamily: font.heading,
    fontSize: "1rem",
    fontWeight: font.weightBold,
    lineHeight: 1.25,
    transitionDuration: motion.hover,
    transitionProperty: "color",
  },
  meta: {
    overflow: "hidden",
    color: colors.mutedForeground,
    fontSize: "0.8125rem",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  titleBar: {
    width: "90%",
  },
  shortBar: {
    width: "60%",
  },
  countBar: {
    width: "8rem",
  },
})

export function GroupTitles({ groupId, mediaCount }: { groupId: string; mediaCount: number }) {
  const { sort = "recent" } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  return (
    <div sx={groupStyles.panel}>
      <div sx={groupStyles.toolbar}>
        <Suspense
          fallback={<Skeleton aria-hidden sx={[groupStyles.count, styles.countBar]} text />}
        >
          <TitleCount groupId={groupId} />
        </Suspense>
        <Tabs
          onValueChange={(next: GroupMediaSort) => {
            void navigate({
              resetScroll: false,
              search: (previous) => ({
                ...previous,
                sort: next === "recent" ? undefined : next,
                page: undefined,
              }),
            })
          }}
          value={sort}
        >
          <TabsList aria-label={m.group_titles_sort()}>
            {GROUP_MEDIA_SORTS.map((value) => (
              <TabsTab key={value} value={value}>
                {SORT_LABELS[value]()}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <Suspense fallback={<GroupTitlesSkeleton count={mediaCount} />}>
        <GroupTitleGrid groupId={groupId} />
      </Suspense>
    </div>
  )
}

function useGroupMedias(groupId: string) {
  const { sort = "recent", page = 1 } = routeApi.useSearch()
  const contentRatings = useDeferredValue(useSettings().contentRating)

  return useSuspenseQuery(
    groupMediasQueryOptions(groupId, contentRatings, {
      page,
      perPage: GROUP_TITLES_PER_PAGE,
      sort,
    }),
  )
}

function TitleCount({ groupId }: { groupId: string }) {
  const { data } = useGroupMedias(groupId)

  return (
    <p sx={groupStyles.count}>
      {isSingular(data.meta.total)
        ? m.group_titles_count_one({ count: formatNumber(data.meta.total) })
        : m.group_titles_count({ count: formatNumber(data.meta.total) })}
    </p>
  )
}

function GroupTitleGrid({ groupId }: { groupId: string }) {
  const search = routeApi.useSearch()
  const { page = 1 } = search
  const navigate = routeApi.useNavigate()
  const { data } = useGroupMedias(groupId)

  if (data.data.length === 0) {
    return <GroupTabEmpty illustration={ShelfIllustration}>{m.group_titles_empty()}</GroupTabEmpty>
  }

  return (
    <>
      <ul sx={styles.grid}>
        {data.data.map((media) => (
          <TitleCard key={media.id} media={media} />
        ))}
      </ul>
      <PagePagination
        onJump={(target) => {
          void navigate({
            search: (previous) => ({ ...previous, page: target === 1 ? undefined : target }),
          })
        }}
        page={page}
        pageCount={Math.ceil(data.meta.total / GROUP_TITLES_PER_PAGE)}
        renderLink={(target) => (
          <Link
            params={{ groupId }}
            search={{ ...search, page: target === 1 ? undefined : target }}
            to="/groups/$groupId"
          />
        )}
      />
    </>
  )
}

function TitleCard({ media }: { media: GroupMedia }) {
  const now = useNow()

  return (
    <li>
      <Link params={{ mediaId: media.id }} to="/media/$mediaId" {...stylex.props(styles.card)}>
        <span sx={styles.coverFrame}>
          <Cover alt={media.title ?? ""} src={media.coverUrl} sx={styles.cover} />
          <span sx={[styles.pill, styles.byUs]}>
            {m.group_titles_by_us({ count: media.chapterCount })}
          </span>
          <span sx={[styles.pill, styles.latest]}>
            {m.chapter_number({ number: media.latestNumber })}
          </span>
        </span>
        <span sx={styles.text}>
          <span sx={[styles.title, styles.clamp]}>{media.title ?? m.media_untitled()}</span>
          {media.authors.length === 0 ? null : (
            <span sx={styles.meta}>{media.authors.join(", ")}</span>
          )}
          <span sx={styles.meta}>
            {m.group_titles_last_release({
              time: formatTimeAgo(new Date(media.latestAt), now, "short"),
            })}
          </span>
        </span>
      </Link>
    </li>
  )
}

/**
 * One card per title on the page, with the lines a typical card has: a two-line title, the
 * authors and the last release. A single 1rem bar under ten covers grew into twenty-four taller
 * cards once the titles came back.
 */
function GroupTitlesSkeleton({ count }: { count: number }) {
  return (
    <ul aria-hidden sx={styles.grid}>
      {range(0, Math.min(Math.max(count, 1), GROUP_TITLES_PER_PAGE)).map((index) => (
        <li key={index} sx={styles.card}>
          <CoverSkeleton sx={styles.cover} />
          <span sx={styles.text}>
            <div>
              <Skeleton sx={[styles.title, styles.titleBar]} text />
              <Skeleton sx={[styles.title, styles.shortBar]} text />
            </div>
            <Skeleton sx={[styles.meta, styles.shortBar]} text />
            <Skeleton sx={[styles.meta, styles.shortBar]} text />
          </span>
        </li>
      ))}
    </ul>
  )
}
