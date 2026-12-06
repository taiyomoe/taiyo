import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { prefetchRanking } from "@/features/rankings/api/rankings"
import { RankingsPage } from "@/features/rankings/components/rankings-page"
import { RANKING_CATEGORIES, RANKING_PERIODS } from "@/features/rankings/lib/rankings"
import { getSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

const searchSchema = z.object({
  category: z.enum(RANKING_CATEGORIES).optional().catch(undefined),
  period: z.enum(RANKING_PERIODS).optional().catch(undefined),
})

export const Route = createFileRoute("/_authed/rankings")({
  head: () => ({ meta: [{ title: m.rankings_meta_title() }] }),
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    category: search.category ?? "readers",
    period: search.period ?? "week",
  }),
  loader: async ({ context, deps }) => {
    const prefetch = prefetchRanking(context.queryClient, deps, {
      viewerId: context.session.user.id,
      contentRatings: getSettings(context.session).contentRating,
    }).catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: RankingsPage,
  // The page shows its own placeholders while its data loads (every query it reads sits in its own
  // `Suspense`, or does not suspend), so the page is its own pending state: it fills in, in place.
  pendingComponent: RankingsPage,
})
