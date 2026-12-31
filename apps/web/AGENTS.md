# @taiyomoe/web

TanStack Start (React) over `apps/api`, read through the Hono RPC client in `src/lib/api.ts`. Styling is StyleX only; there is no utility-class framework. `src/styles.css` holds only what StyleX cannot: shared `@keyframes` and descendant rules into `@taiyomoe/ui` internals.

## Data loading

- The loader only primes the cache. Pages read data with `useSuspenseQuery` / `useQuery`, never `Route.useLoaderData()` alone: without a hook subscription the query is inactive (no refetch on invalidation or focus, eligible for GC). The page must still work if the loader is deleted.
- Loaders fire `void context.queryClient.query(options).catch(noop)` and do not await it on the client, so the query hook owns loading and errors. When the page reads the query inside its own `<Suspense>`, also `if (import.meta.env.SSR) await` it, or SSR streams the skeleton instead of the content.
- Write routes for the success case: `defaultPendingComponent` / `defaultErrorComponent` handle the rest. Extend those rather than adding per-route boundaries.
- A hard load does not stream a pending state: `useSuspenseQuery` holds the HTML until the data resolves, so a slow API shows up as time to first byte. A route that must paint first needs a non-suspending `useQuery` with its own skeleton.

## Errors

- An unreachable API is a `TypeError` from `fetch`, not an API error, and falls back to the generic message. A stub API used in tests must send CORS headers, or the client-side refetch fails as a `TypeError` before the envelope is read.
- A browser request failing with no response headers at all is almost always CORS: the API only honours credentials for origins in `CORS_ALLOWED_ORIGINS`, which `pnpm bootstrap` sets for this checkout.

## First load

- Everything the shell imports statically ships in every first load. Load popups, dialogs and rare banners with `lazy()` behind the state that shows them. Import `tags` from `@taiyomoe/config` only where tag names are shown; `isTagKey` / `tagKeys` validate without the catalogue.
- `vite.config.ts` splits a route's `pendingComponent` into its page's chunk, so a page module exports its own `XPageSkeleton` next to the page. A route without one falls back to `DefaultPendingComponent`, which stays in the first load. Every signed-in page renders its own `AppShell`, so its skeleton renders the same shell (same `overlayNavbar`) around its placeholders; a bare skeleton takes the sidebar and the navbar off screen while the page loads.

## Open Graph cards

- Cards fetch anonymously (`createApiClient({ withSession: false })`): a cached card must never show a private list.
- After changing `packages/ui/src/utils/scene/shaders.ts`, rerun `pnpm -F @taiyomoe/web render:og-media` (needs ffmpeg and a GPU).

## Legal pages

`src/routes/{privacy,terms,dmca}.tsx` must describe only what the service does. A change that stores a new kind of user content, or sends personal data to a new third party, updates `privacy.tsx` ("What we collect", "Who else sees it") in the same change, and so does removing one.
