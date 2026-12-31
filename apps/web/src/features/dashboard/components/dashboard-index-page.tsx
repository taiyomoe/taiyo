import { getRouteApi } from "@tanstack/react-router"
import { DashboardHome } from "@/features/dashboard/components/home/dashboard-home"
import { OverviewPage } from "@/features/dashboard/components/overview/overview-page"
import { getPermissions } from "@/lib/permissions"
import { useSession } from "@/lib/session"

const routeApi = getRouteApi("/_authed/dashboard/")

export function DashboardIndexPage() {
  const session = useSession()
  const { overviewQueryOptions } = routeApi.useRouteContext()
  const { range } = routeApi.useLoaderDeps()
  const { compare = true } = routeApi.useSearch()

  if (!getPermissions(session.user)("dashboard.viewStats")) {
    return <DashboardHome name={session.user.name} nameEffect={session.user.nameEffect} />
  }

  return (
    <OverviewPage
      compare={compare}
      queryOptions={overviewQueryOptions}
      range={range}
      user={session.user}
    />
  )
}
