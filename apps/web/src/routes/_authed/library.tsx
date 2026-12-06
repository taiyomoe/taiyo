import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { libraryCountsQueryOptions, libraryQueryOptions } from "@/features/library/api/library"
import { LibraryPage } from "@/features/library/components/library-page"
import { LIBRARY_PER_PAGE, librarySearchSchema } from "@/features/library/lib/library-search"
import { getSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/library")({
  head: () => ({ meta: [{ title: m.library_meta_title() }] }),
  validateSearch: librarySearchSchema,
  loaderDeps: ({ search: { status, sort, q, page } }) => ({ status, sort, q, page }),
  loader: async ({ context, deps }) => {
    const prefetch = Promise.all([
      context.queryClient.query(
        libraryQueryOptions({
          status: deps.status,
          sort: deps.sort ?? "read",
          q: deps.q ?? "",
          page: deps.page ?? 1,
          perPage: LIBRARY_PER_PAGE,
          contentRatings: getSettings(context.session).contentRating,
        }),
      ),
      context.queryClient.query(libraryCountsQueryOptions()),
    ]).catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: LibraryPage,
  // The page shows its own placeholders while its data loads (every query it reads sits in its own
  // `Suspense`, or does not suspend), so the page is its own pending state: it fills in, in place.
  pendingComponent: LibraryPage,
})
