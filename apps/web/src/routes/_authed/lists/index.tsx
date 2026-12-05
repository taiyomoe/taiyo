import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { myListsQueryOptions, topListsQueryOptions } from "@/features/lists/api/lists"
import { ListsPage, ListsPagePending } from "@/features/lists/components/lists-page/lists-page"
import { getSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const searchSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).optional().catch(undefined),
})

export const Route = createFileRoute("/_authed/lists/")({
  head: () => ({ meta: [{ title: m.lists_meta_title() }] }),
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ context, deps: { page } }) => {
    const contentRatings = getSettings(context.session).contentRating
    const prefetch = Promise.all([
      context.queryClient.query(topListsQueryOptions(page, contentRatings)),
      context.queryClient.query(myListsQueryOptions(contentRatings)),
    ]).catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: ListsPage,
  pendingComponent: ListsPagePending,
})
