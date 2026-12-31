import { noop } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { myOverviewQueryOptions } from "@/features/dashboard/api/my-overview"
import {
  DashboardLayout,
  DashboardLayoutSkeleton,
} from "@/features/dashboard/components/dashboard-layout"
import { canOpenDashboard } from "@/features/dashboard/lib/dashboard"

export const Route = createFileRoute("/_authed/dashboard")({
  beforeLoad: ({ context }) => {
    if (!canOpenDashboard(context.session.user)) {
      throw redirect({ to: "/" })
    }
  },
  // The sidebar counts, the home page's queues and the overview's attention list all read this.
  // Fetched after the first paint, each of them pushed the page down as it filled in, so the
  // server waits for it and a client navigation starts it as early as it can.
  loader: async ({ context }) => {
    const prefetch = context.queryClient.query(myOverviewQueryOptions).catch(noop)

    if (import.meta.env.SSR) {
      await prefetch
    }
  },
  component: DashboardLayout,
  // The frame while the dashboard itself loads. A page that loads later renders in the outlet, so
  // it keeps the frame: its own skeleton, or the router's fallback, only fills the content area.
  pendingComponent: DashboardLayoutSkeleton,
})
