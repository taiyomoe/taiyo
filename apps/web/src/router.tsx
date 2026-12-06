import { QueryClient } from "@tanstack/react-query"
import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"
import { DefaultErrorComponent } from "@/components/boundaries/default-error-component"
import { DefaultPendingComponent } from "@/components/boundaries/default-pending-component"
import { PageNotFound } from "@/components/boundaries/not-found-page"
import { routeTree } from "./routeTree.gen"

export function getRouter() {
  // One client per router, so per request on the server: a module-level one would share a user's
  // cache with another's SSR response.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // The default 3 retries hold an unreachable API on the pending component for ~10 s.
        retry: 1,
        // Load-bearing: preload on hover would otherwise refetch on every hover and burn
        // rate-limited endpoints (POST /medias/search allows 60 requests a minute).
        staleTime: 60_000,
      },
    },
  })
  const router = createTanStackRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // `html` scrolls smoothly for in-page anchors, and the router's `scrollTo` would follow it:
    // every navigation, and every back to a restored position, would glide instead of landing.
    scrollRestorationBehavior: "instant",
    defaultPreload: "intent",
    // TanStack Query is the only cache: the router's own would shadow it.
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: DefaultPendingComponent,
    defaultErrorComponent: DefaultErrorComponent,
    defaultNotFoundComponent: PageNotFound,
  })

  setupRouterSsrQueryIntegration({ router, queryClient })

  return router
}

declare module "@tanstack/react-router" {
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
