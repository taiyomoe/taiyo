import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import {
  notificationCountsQueryOptions,
  notificationsQueryOptions,
} from "@/features/notifications/api/notifications"
import { NotificationsPage } from "@/features/notifications/components/notifications-page"
import {
  NOTIFICATIONS_PER_PAGE,
  notificationsSearchSchema,
} from "@/features/notifications/lib/pagination"
import { m } from "@/paraglide/messages"

const FIRST_PAGE = 1

export const Route = createFileRoute("/_authed/notifications")({
  head: () => ({ meta: [{ title: m.notifications_meta_title() }] }),
  validateSearch: notificationsSearchSchema,
  loaderDeps: ({ search: { page, category, unread, q } }) => ({
    page: page ?? FIRST_PAGE,
    category,
    unread,
    q,
  }),
  loader: async ({ context, deps }) => {
    const prefetch = Promise.all([
      context.queryClient
        .query(notificationsQueryOptions({ ...deps, perPage: NOTIFICATIONS_PER_PAGE }))
        .catch(noop),
      // The counts head the page and badge the categories: fetched only on the client, the
      // summary line filled in late and, on a phone, the category chips widened one by one and
      // pushed the rest of the row along.
      context.queryClient.query(notificationCountsQueryOptions()).catch(noop),
    ])

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: NotificationsPage,
  // The page shows its own placeholders while its data loads (every query it reads sits in its own
  // `Suspense`, or does not suspend), so the page is its own pending state: it fills in, in place.
  pendingComponent: NotificationsPage,
})
