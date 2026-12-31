import { noop } from "@tanstack/react-query"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { z } from "zod"
import { isNotFoundError } from "@/components/boundaries/not-found-page"
import { getRichTextSummary } from "@/components/rich-text/rich-text-document"
import {
  CHAPTER_SORTS,
  mediaChapterFacetsQueryOptions,
  mediaChaptersQueryOptions,
  upcomingChaptersQueryOptions,
} from "@/features/chapters/api/chapters"
import { commentCountQueryOptions, commentsQueryOptions } from "@/features/comments/api/comments"
import {
  libraryEntryQueryOptions,
  readingProgressQueryOptions,
} from "@/features/library/api/library"
import { mediaQueryOptions } from "@/features/media/api/medias"
import { MediaNotFoundPage } from "@/features/media/components/media-page/media-not-found-page"
import { MediaPage, MediaPagePending } from "@/features/media/components/media-page/media-page"
import { getMainTitle, getSynopsis } from "@/features/media/lib/media-labels"
import { CHAPTERS_PER_PAGE, MEDIA_TABS } from "@/features/media/lib/media-page"
import { pageOgMeta } from "@/features/og/lib/og-meta"
import { serveLinkPreview } from "@/features/og/lib/og-preview"
import { mediaStatsQueryOptions } from "@/features/ratings/api/ratings"
import {
  mediaReviewsQueryOptions,
  myReviewQueryOptions,
  reviewCountQueryOptions,
} from "@/features/reviews/api/reviews"
import { getSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const searchSchema = z.object({
  tab: z.enum(MEDIA_TABS).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(100_000).optional().catch(undefined),
  sort: z.enum(CHAPTER_SORTS).optional().catch(undefined),
  lang: z
    .string()
    .regex(/^[a-z]{2}(?:_[a-z]{2})?$/)
    .optional()
    .catch(undefined),
  volume: z.string().trim().min(1).max(32).optional().catch(undefined),
  q: z.coerce.string().trim().min(1).max(100).optional().catch(undefined),
  unread: z.boolean().optional().catch(undefined),
  comment: z.uuid().optional().catch(undefined),
  coverVolume: z.string().trim().min(1).max(32).optional().catch(undefined),
  coverLang: z
    .string()
    .regex(/^[a-z]{2}(?:_[a-z]{2})?$/)
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute("/_authed/media/$mediaId")({
  server: {
    handlers: {
      GET: ({ request, params, next }) =>
        serveLinkPreview({ request, next, kind: "media", id: params.mediaId }),
    },
  },
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  remountDeps: ({ params }) => params,
  loader: async ({ context, params: { mediaId }, deps }) => {
    const contentRatings = getSettings(context.session).contentRating
    const filters = { contentRatings, language: deps.lang }
    const media = context.queryClient.query(mediaQueryOptions(mediaId))
    const progress = context.queryClient.query(readingProgressQueryOptions(mediaId, contentRatings))
    const chaptersTab = (deps.tab ?? "chapters") === "chapters"
    // The upcoming card renders above the chapter toolbar, so letting it land after the page is
    // shown would push the toolbar and every row down by its height.
    const upcoming = chaptersTab
      ? context.queryClient.query(upcomingChaptersQueryOptions({ contentRatings, mediaId }))
      : Promise.resolve()
    const prefetch = Promise.all(
      [
        media,
        context.queryClient.query(mediaChapterFacetsQueryOptions(mediaId, filters)),
        context.queryClient.query(mediaStatsQueryOptions(mediaId, contentRatings)),
        context.queryClient.query(reviewCountQueryOptions(mediaId, contentRatings)),
        // The tab bar shows the comment count; without it in the first paint the Comments tab
        // widens once the count lands and pushes the tabs after it.
        context.queryClient.query(commentCountQueryOptions({ type: "MEDIA", id: mediaId })),
        ...(chaptersTab
          ? [
              upcoming,
              context.queryClient.query(
                mediaChaptersQueryOptions(mediaId, {
                  ...filters,
                  page: deps.page ?? 1,
                  perPage: CHAPTERS_PER_PAGE,
                  sort: deps.sort ?? "newest",
                  volume: deps.volume,
                  search: deps.q,
                  unread: deps.unread === true,
                }),
              ),
            ]
          : []),
        ...(deps.tab === "comments"
          ? [
              context.queryClient.infiniteQuery(
                commentsQueryOptions({ type: "MEDIA", id: mediaId }, "newest"),
              ),
            ]
          : []),
        ...(deps.tab === "reviews"
          ? [
              context.queryClient.infiniteQuery(
                mediaReviewsQueryOptions(mediaId, "helpful", contentRatings),
              ),
              context.queryClient.query(myReviewQueryOptions(mediaId)),
            ]
          : []),
        context.queryClient.query(libraryEntryQueryOptions(mediaId)),
        progress,
      ].map((query) => query.catch(noop)),
    )

    if (import.meta.env.SSR) {
      await prefetch
    }

    // The reading progress decides whether the sidebar shows its progress card, which sits above
    // "Add to list", "Edit" and, on a phone, the whole page below the sidebar; the upcoming card
    // sits above the chapter list. Both arrive with the media (the requests start together), so
    // waiting for them keeps the pending skeleton up a moment longer instead of letting either
    // card push everything below it down once the page is shown.
    await Promise.all([progress, upcoming].map((query) => query.catch(noop)))

    return media
      .then((data) => ({
        title: getMainTitle(data.titles),
        synopsis: getRichTextSummary(getSynopsis(data.synopsis)),
      }))
      .catch((error: unknown) => {
        if (isNotFoundError(error, "MEDIA_NOT_FOUND")) {
          throw notFound()
        }

        return { title: null, synopsis: null }
      })
  },
  head: ({ loaderData, params }) => {
    const title = loaderData?.title ?? null

    return {
      meta: [
        {
          title: title === null ? m.media_meta_title_fallback() : m.media_meta_title({ title }),
        },
        ...pageOgMeta({
          kind: "media",
          id: params.mediaId,
          title,
          description: loaderData?.synopsis,
        }),
      ],
    }
  },
  component: MediaPage,
  pendingComponent: MediaPagePending,
  notFoundComponent: MediaNotFoundPage,
})
