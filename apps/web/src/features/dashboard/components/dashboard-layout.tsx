import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Outlet } from "@tanstack/react-router"
import { type ReactNode, useEffect } from "react"
import { PageSkeleton } from "@/components/layout/page-body-skeleton"
import { AppShell } from "@/components/shell/app-shell"
import { myOverviewQueryOptions } from "@/features/dashboard/api/my-overview"
import { getVisibleQueues } from "@/features/dashboard/lib/dashboard-queues"
import { DASHBOARD_SECTIONS } from "@/features/dashboard/lib/dashboard-sections"
import { usePermissions } from "@/lib/permissions"
import { useSession } from "@/lib/session"

export function DashboardLayout() {
  return (
    <DashboardFrame>
      <Outlet />
    </DashboardFrame>
  )
}

/**
 * The dashboard while its route loads: the same shell and sidebar the pages render in, with a
 * placeholder where the page goes. A page that loads later keeps the frame on its own, since it
 * renders in the outlet.
 */
export function DashboardLayoutSkeleton() {
  return (
    <DashboardFrame>
      <PageSkeleton />
    </DashboardFrame>
  )
}

function DashboardFrame({ children }: { children: ReactNode }) {
  const session = useSession()
  const can = usePermissions(session.user)
  const queryClient = useQueryClient()
  const { data: overview } = useQuery(myOverviewQueryOptions)
  const counts = new Map<string, number>([
    ...getVisibleQueues(overview?.queues).map(({ to, count }) => [to, count] as const),
    ...(overview === undefined ? [] : [["/dashboard/invitations", overview.invitations] as const]),
  ])

  // Any action taken in the dashboard can empty a queue: refresh the counts after each one.
  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (event.type === "updated" && event.action.type === "success") {
          void queryClient.invalidateQueries({ queryKey: myOverviewQueryOptions.queryKey })
        }
      }),
    [queryClient],
  )

  return (
    <AppShell
      sections={DASHBOARD_SECTIONS.map(({ items, ...section }) => ({
        ...section,
        items: items
          .filter((item) => item.visible(can))
          .map((item) => ({ ...item, count: counts.get(item.to ?? "") })),
      })).filter((section) => section.items.length > 0)}
    >
      {children}
    </AppShell>
  )
}
