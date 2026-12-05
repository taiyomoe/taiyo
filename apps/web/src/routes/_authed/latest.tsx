import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { latestMediaUpdatesQueryOptions } from "@/features/chapters/api/chapters"
import { LatestPage, LatestPagePending } from "@/features/latest/components/latest-page"
import { LATEST_MEDIAS_PER_PAGE } from "@/features/latest/lib/pagination"
import { getSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const FIRST_PAGE = 1
const searchSchema = z.object({
  page: z.coerce.number().int().min(FIRST_PAGE).max(100_000).optional().catch(undefined),
})

export const Route = createFileRoute("/_authed/latest")({
  head: () => ({ meta: [{ title: m.latest_meta_title() }] }),
  validateSearch: searchSchema,
  loaderDeps: ({ search: { page } }) => ({ page: page ?? FIRST_PAGE }),
  loader: async ({ context, deps: { page } }) => {
    const prefetch = context.queryClient
      .query(
        latestMediaUpdatesQueryOptions(
          getSettings(context.session).contentRating,
          page,
          LATEST_MEDIAS_PER_PAGE,
        ),
      )
      .catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: LatestPage,
  pendingComponent: LatestPagePending,
})
