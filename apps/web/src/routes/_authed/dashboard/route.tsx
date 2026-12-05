import { createFileRoute, redirect } from "@tanstack/react-router"
import { DashboardLayout } from "@/features/dashboard/components/dashboard-layout"
import { canOpenDashboard } from "@/features/dashboard/lib/dashboard"

export const Route = createFileRoute("/_authed/dashboard")({
  beforeLoad: ({ context }) => {
    if (!canOpenDashboard(context.session.user)) {
      throw redirect({ to: "/" })
    }
  },
  component: DashboardLayout,
})
