import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { shopQueryOptions } from "@/features/shop/api/shop"
import { ShopPage, ShopPagePending } from "@/features/shop/components/shop-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/shop")({
  head: () => ({ meta: [{ title: m.shop_meta_title() }] }),
  loader: async ({ context }) => {
    const prefetch = context.queryClient.query(shopQueryOptions).catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: ShopPage,
  pendingComponent: ShopPagePending,
})
