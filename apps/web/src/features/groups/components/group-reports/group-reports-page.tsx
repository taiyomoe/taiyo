import { CancelCircle, CheckCircle } from "@taiyomoe/ui/components/icons"
import { FlagIllustration, SearchIllustration } from "@taiyomoe/ui/components/illustrations"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { useQuery } from "@tanstack/react-query"
import { getRouteApi, Link } from "@tanstack/react-router"
import { useDeferredValue, useState } from "react"
import type { GroupReportsFilter } from "@/features/groups/api/groups"
import type { GroupReportDialog } from "@/features/groups/components/group-reports/group-report-dialogs"
import { FilterChoice, FilterSelect, FilterToolbar } from "@/components/filters/filter-toolbar"
import { DashboardPage } from "@/components/layout/dashboard-page"
import { PagePagination } from "@/components/pagination/page-pagination"
import { CATALOG_PER_PAGE } from "@/features/catalog/api/catalog"
import { BulkBar } from "@/features/catalog/components/shared/bulk-bar"
import {
  SkeletonActions,
  SkeletonIconText,
  SkeletonMediaCell,
  SkeletonText,
  SkeletonUsers,
} from "@/features/catalog/components/shared/catalog-skeletons"
import {
  CatalogFooter,
  CatalogTable,
  VisuallyHidden,
} from "@/features/catalog/components/shared/catalog-table"
import { useSelection } from "@/features/catalog/hooks/use-selection"
import { catalogStyles } from "@/features/catalog/lib/catalog-styles"
import { formatNumber } from "@/features/dashboard/lib/format"
import { groupReportsQueryOptions, useReviewGroupReports } from "@/features/groups/api/groups"
import { GroupReportDialogs } from "@/features/groups/components/group-reports/group-report-dialogs"
import { GroupReportRow } from "@/features/groups/components/group-reports/group-report-row"
import { toastGroupsResult } from "@/features/groups/lib/group-bulk-toast"
import {
  GROUP_REPORT_REASON_OPTIONS,
  GROUP_REPORT_STATUS_OPTIONS,
} from "@/features/groups/lib/group-report-labels"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

const routeApi = getRouteApi("/_authed/dashboard/group-reports")
const DONE = {
  RESOLVED: m.group_reports_bulk_resolved,
  DISMISSED: m.group_reports_bulk_dismissed,
}
const SKIP_REASONS = { NOT_PENDING: m.group_requests_skipped_closed }

export function GroupReportsPage() {
  const params = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const filter: GroupReportsFilter = {
    status: params.status ?? "PENDING",
    reason: params.reason,
    page: params.page ?? 1,
  }
  const { data, isPlaceholderData } = useQuery(groupReportsQueryOptions(useDeferredValue(filter)))
  const pending = filter.status === "PENDING"
  const unfiltered = pending && filter.reason === undefined
  const selection = useSelection(data?.data.map((report) => report.id) ?? [])
  const review = useReviewGroupReports()
  const [dialog, setDialog] = useState<GroupReportDialog | null>(null)
  const search = (next: GroupReportsFilter) => ({
    status: next.status === "PENDING" ? undefined : next.status,
    reason: next.reason,
    page: next.page === 1 ? undefined : next.page,
  })
  const update = (patch: Partial<GroupReportsFilter>) => {
    void navigate({ replace: true, search: search({ ...filter, ...patch, page: patch.page ?? 1 }) })
  }
  const bulk = (kind: "RESOLVED" | "DISMISSED") => () => {
    setDialog({
      kind,
      reports: data?.data.filter((report) => selection.has(report.id)) ?? [],
      bulk: true,
    })
  }

  return (
    <DashboardPage subtitle={m.reports_subtitle()} title={m.reports_title()}>
      <CatalogTable
        bulkBar={
          <BulkBar count={selection.ids.length} onClear={selection.clear}>
            <Button onClick={bulk("RESOLVED")} variant="outline">
              <CheckCircle />
              {m.reports_resolve()}
            </Button>
            <Button onClick={bulk("DISMISSED")} variant="outline">
              <CancelCircle />
              {m.reports_dismiss()}
            </Button>
          </BulkBar>
        }
        columns={[
          {
            key: "group",
            label: m.all_groups_column_group(),
            skeleton: <SkeletonMediaCell narrow={{ from: "4xl", content: "pills" }} thumb="logo" />,
          },
          {
            key: "reason",
            label: m.group_report_reason(),
            width: catalogStyles.colTarget,
            from: "3xl",
            skeleton: <SkeletonIconText width="8rem" />,
          },
          {
            key: "reporter",
            label: m.group_reports_column_reporter(),
            width: catalogStyles.colWide,
            from: "4xl",
            skeleton: <SkeletonUsers />,
          },
          {
            key: "date",
            label: m.group_reports_column_reported(),
            width: catalogStyles.colWide,
            from: "3xl",
            skeleton: <SkeletonText width="5.5rem" />,
          },
          {
            key: "actions",
            label: <VisuallyHidden>{m.catalog_column_actions()}</VisuallyHidden>,
            width: catalogStyles.colActions,
            skeleton: <SkeletonActions />,
          },
        ]}
        empty={
          data?.data.length === 0
            ? {
                illustration: unfiltered ? FlagIllustration : SearchIllustration,
                title: unfiltered ? m.review_empty_title() : m.group_reports_empty_filtered(),
                description: unfiltered
                  ? m.group_reports_empty_description()
                  : m.catalog_empty_description(),
              }
            : null
        }
        fetching={isPlaceholderData}
        footer={
          data === undefined ? null : (
            <CatalogFooter total={m.catalog_results({ count: formatNumber(data.meta.total) })}>
              <PagePagination
                fit="container"
                onJump={(page) => {
                  update({ page })
                }}
                page={filter.page}
                pageCount={Math.ceil(data.meta.total / CATALOG_PER_PAGE)}
                renderLink={(page) => (
                  <Link search={search({ ...filter, page })} to="/dashboard/group-reports" />
                )}
              />
            </CatalogFooter>
          )
        }
        loading={data === undefined}
        selection={pending ? selection : undefined}
        skeletonRows={CATALOG_PER_PAGE}
        toolbar={
          <FilterToolbar>
            <FilterChoice
              label={m.group_reports_status()}
              onChange={(status) => {
                update({ status })
              }}
              options={GROUP_REPORT_STATUS_OPTIONS}
              value={filter.status}
            />
            <FilterSelect
              allLabel={m.group_reports_all_reasons()}
              label={m.group_report_reason()}
              onChange={(reason) => {
                update({ reason })
              }}
              options={GROUP_REPORT_REASON_OPTIONS}
              value={filter.reason}
            />
          </FilterToolbar>
        }
      >
        {data?.data.map((report) => (
          <GroupReportRow
            key={report.id}
            onDetails={() => {
              setDialog({ kind: "details", reports: [report], bulk: false })
            }}
            onReview={(kind) => {
              setDialog({ kind, reports: [report], bulk: false })
            }}
            report={report}
            selection={pending ? selection : undefined}
          />
        ))}
      </CatalogTable>
      <GroupReportDialogs
        dialog={dialog}
        error={review.isError ? getErrorMessage(review.error) : null}
        onClose={() => {
          setDialog(null)
          review.reset()
        }}
        onOpenReview={(kind, report) => {
          setDialog({ kind, reports: [report], bulk: false })
        }}
        onReview={(status, reports, note) => {
          review.mutate(
            {
              reportIds: reports.map((report) => report.id),
              status,
              ...(note === "" ? {} : { note }),
            },
            {
              onSuccess: (result) => {
                toastGroupsResult(result, DONE[status], SKIP_REASONS)

                if (dialog?.bulk === true) {
                  selection.clear()
                }

                setDialog(null)
              },
            },
          )
        }}
        pending={review.isPending}
      />
    </DashboardPage>
  )
}
