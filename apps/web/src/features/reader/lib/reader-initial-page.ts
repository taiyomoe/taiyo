/** The index of the page a chapter opens on: the requested one, else where you stopped if `resume` is on. */
export const getInitialPage = ({
  pages,
  requestedPage,
  history,
  resume,
}: {
  pages: ReadonlyArray<{ id: string }>
  requestedPage: number | undefined
  history: { pageId: string | null; completed: boolean } | null
  resume: boolean
}) => {
  if (requestedPage !== undefined) {
    return Math.min(Math.max(requestedPage - 1, 0), pages.length - 1)
  }

  if (!resume || history === null || history.completed) {
    return 0
  }

  return Math.max(
    pages.findIndex((page) => page.id === history.pageId),
    0,
  )
}
