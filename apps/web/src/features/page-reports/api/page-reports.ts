import type { PageReportReason, PageReportStatus } from "@taiyomoe/db/constants"
import type { InferResponseType } from "hono/client"
import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { removeFromOpenQueue } from "@/features/dashboard/lib/optimistic-removal"
import { api } from "@/lib/api"
import { unwrap, unwrapEnvelope } from "@/lib/envelope"

export const PAGE_REPORTS_PER_PAGE = 20

export type PageReportsFilter = {
  /** Every status when undefined. */
  status?: PageReportStatus | undefined
  reason?: PageReportReason | undefined
  search?: string | undefined
  page: number
}

export type PageReport = InferResponseType<
  (typeof api.chapters)["page-reports"]["$get"],
  200
>["data"][number]

export const pageReportsQueryOptions = (filter: PageReportsFilter) =>
  queryOptions({
    queryKey: ["page-reports", filter],
    queryFn: async ({ signal }) =>
      unwrapEnvelope(
        await api.chapters["page-reports"].$get(
          {
            query: {
              page: String(filter.page),
              perPage: String(PAGE_REPORTS_PER_PAGE),
              ...(filter.status === undefined ? {} : { status: filter.status }),
              ...(filter.reason === undefined ? {} : { reason: filter.reason }),
              ...(filter.search === undefined ? {} : { search: filter.search }),
            },
          },
          { init: { signal } },
        ),
      ),
    placeholderData: keepPreviousData,
  })

export function useClosePageReports() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (json: { reportIds: string[]; status: "RESOLVED" | "DISMISSED" }) =>
      unwrap(await api.chapters["page-reports"].$patch({ json })),
    onMutate: async ({ reportIds }) => {
      const ids = new Set(reportIds)
      // The server also closes every other open report on the same pages, so those rows go too.
      const pageOf = (report: PageReport) =>
        report.page === null ? null : `${report.chapter.id}:${report.page}`

      return {
        restore: await removeFromOpenQueue<PageReport>({
          queryClient,
          queue: "page-reports",
          isRemoved: (report, reports) => {
            const page = pageOf(report)

            return (
              ids.has(report.id) ||
              (page !== null &&
                reports.some((closed) => ids.has(closed.id) && pageOf(closed) === page))
            )
          },
        }),
      }
    },
    onError: (_error, _variables, result) => {
      result?.restore()
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["page-reports"] }),
  })
}
