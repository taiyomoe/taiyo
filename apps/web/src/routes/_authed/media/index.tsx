import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { AdvancedSearchPage } from "@/features/advanced-search/components/advanced-search-page"
import {
  advancedSearchSchema,
  parseAdvancedSearch,
  toSearchBody,
} from "@/features/advanced-search/lib/advanced-search"
import { searchMediasQueryOptions } from "@/features/media/api/medias"
import { getSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/media/")({
  head: () => ({
    meta: [
      { title: m.search_meta_title() },
      { name: "description", content: m.search_meta_description() },
    ],
  }),
  validateSearch: advancedSearchSchema,
  loaderDeps: ({ search: { view: _view, ...deps } }) => deps,
  loader: async ({ context, deps }) => {
    const prefetch = context.queryClient
      .query(
        searchMediasQueryOptions(
          toSearchBody(parseAdvancedSearch(deps), getSettings(context.session).contentRating),
        ),
      )
      .catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: AdvancedSearchPage,
  // The page shows its own placeholders while its data loads (every query it reads sits in its own
  // `Suspense`, or does not suspend), so the page is its own pending state: it fills in, in place.
  pendingComponent: AdvancedSearchPage,
})
