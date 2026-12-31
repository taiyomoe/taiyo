import type { QueryClient, QueryKey } from "@tanstack/react-query"

type Listing<Row> = { data: Row[]; meta: { total: number } }

// A moderation queue's pages are cached under `[queue, filter]`. Only the pages listing open
// reports lose a row when reports are closed: the other statuses gain one at the refetch instead.
const listsOpenReports = (queryKey: QueryKey) => {
  const filter = queryKey[1]

  return typeof filter === "object" && filter !== null && "status" in filter
    ? filter.status === "OPEN"
    : false
}

/**
 * Takes closed reports out of every cached page of a queue's open reports, so their rows leave
 * as soon as the moderator acts instead of after the round trip, with the "closing" state in
 * between. Returns what puts them back if the request fails.
 */
export async function removeFromOpenQueue<Row>({
  queryClient,
  queue,
  isRemoved,
}: {
  queryClient: QueryClient
  queue: string
  isRemoved: (row: Row, rows: Row[]) => boolean
}) {
  const filters = {
    queryKey: [queue],
    predicate: ({ queryKey }: { queryKey: QueryKey }) => listsOpenReports(queryKey),
  }

  // A refetch already on its way would land after this and bring the rows back.
  await queryClient.cancelQueries(filters)

  const snapshot = queryClient.getQueriesData<Listing<Row>>(filters)

  for (const [queryKey, listing] of snapshot) {
    if (listing === undefined) {
      continue
    }

    const data = listing.data.filter((row) => !isRemoved(row, listing.data))
    const removed = listing.data.length - data.length

    // A page emptied while later pages still hold reports is left as it is: showing it empty
    // would flash the empty state before the refetch fills it from the next page.
    if (removed === 0 || (data.length === 0 && listing.meta.total > removed)) {
      continue
    }

    queryClient.setQueryData<Listing<Row>>(queryKey, {
      ...listing,
      data,
      meta: { ...listing.meta, total: listing.meta.total - removed },
    })
  }

  return () => {
    for (const [queryKey, listing] of snapshot) {
      queryClient.setQueryData(queryKey, listing)
    }
  }
}
