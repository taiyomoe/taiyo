import { noop } from "@tanstack/react-query"
import { createFileRoute, notFound, redirect } from "@tanstack/react-router"
import { z } from "zod"
import { isNotFoundError } from "@/components/boundaries/not-found-page"
import { ChapterNotFoundPage } from "@/features/chapters/components/chapter-not-found-page"
import { getChapterLabel } from "@/features/chapters/lib/chapter-label"
import { commentCountQueryOptions } from "@/features/comments/api/comments"
import { mediaQueryOptions } from "@/features/media/api/medias"
import { getMainTitle } from "@/features/media/lib/media-labels"
import { pageOgMeta } from "@/features/og/lib/og-meta"
import { serveLinkPreview } from "@/features/og/lib/og-preview"
import { chapterReaderQueryOptions } from "@/features/reader/api/reader"
import { ReaderPage } from "@/features/reader/components/reader-page"
import { ReaderSplash } from "@/features/reader/components/reader-splash"
import { getInitialPage } from "@/features/reader/lib/reader-initial-page"
import { chapterQueryOptions } from "@/features/uploads/api/submissions"
import { getLockedMediaId } from "@/lib/envelope"
import { getSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const searchSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).optional().catch(undefined),
  comment: z.uuid().optional().catch(undefined),
})

export const Route = createFileRoute("/_authed/chapters/$chapterId/")({
  server: {
    handlers: {
      GET: ({ request, params, next }) =>
        serveLinkPreview({ request, next, kind: "chapters", id: params.chapterId }),
    },
  },
  validateSearch: searchSchema,
  shouldReload: false,
  loader: async ({ context, params: { chapterId }, location }) => {
    const chapter = context.queryClient.query(chapterQueryOptions(chapterId))
    const media = chapter.then((data) => context.queryClient.query(mediaQueryOptions(data.mediaId)))
    const reader = context.queryClient.query(
      chapterReaderQueryOptions(chapterId, getSettings(context.session).contentRating),
    )
    const prefetch = Promise.all([media, reader]).catch(noop)

    // The toolbar's comments button grows from an icon to a labelled count once the count is
    // known, which shifts the button under a reader's finger. Asking for it with the chapter
    // usually lands it before the reader mounts. It is not awaited: a chapter that is not
    // published has no count, and the first paint must not wait on it.
    void context.queryClient
      .query(commentCountQueryOptions({ type: "CHAPTER", id: chapterId }))
      .catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }

    const chapterData = await chapter.catch((error: unknown) => {
      if (isNotFoundError(error, "CHAPTER_NOT_FOUND")) {
        throw notFound()
      }

      const lockedMediaId = getLockedMediaId(error)

      if (lockedMediaId !== null) {
        throw redirect({ to: "/media/$mediaId", params: { mediaId: lockedMediaId } })
      }

      return null
    })
    const mediaData = await media.catch(() => null)
    const pages = chapterData?.pages ?? []
    const requestedPage = searchSchema.parse(location.search).page
    const history = import.meta.env.SSR
      ? await reader.then((data) => data.history, noop)
      : undefined
    // The `resume` setting lives in the browser's storage and client navigations do not wait for
    // the history, so only preload a page the reader opens whatever they turn out to be.
    const initialPage = (resume: boolean) =>
      getInitialPage({ pages, requestedPage, history: history ?? null, resume })
    const firstPage =
      (requestedPage !== undefined || history !== undefined) &&
      initialPage(true) === initialPage(false)
        ? pages[initialPage(true)]
        : undefined
    const labels =
      chapterData === null || mediaData === null
        ? null
        : {
            chapter: getChapterLabel(chapterData),
            media: getMainTitle(mediaData.titles) ?? m.media_untitled(),
          }

    return {
      title: labels === null ? null : m.reader_meta_title(labels),
      heading: labels === null ? null : `${labels.chapter} · ${labels.media}`,
      firstPageUrl: firstPage?.url ?? null,
    }
  },
  head: ({ loaderData, params }) => ({
    meta: [
      { title: loaderData?.title ?? m.reader_meta_title_fallback() },
      { name: "robots", content: "noindex" },
      ...pageOgMeta({ kind: "chapters", id: params.chapterId, title: loaderData?.heading ?? null }),
    ],
    links:
      loaderData?.firstPageUrl === undefined || loaderData.firstPageUrl === null
        ? []
        : [{ rel: "preload", as: "image", href: loaderData.firstPageUrl, fetchPriority: "high" }],
  }),
  component: ReaderPage,
  // The reader's own loading screen: the reader has no app shell to keep.
  pendingComponent: ReaderSplash,
  notFoundComponent: ChapterNotFoundPage,
})
