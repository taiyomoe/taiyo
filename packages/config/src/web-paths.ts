const withSearch = (path: string, search: Record<string, string | undefined>) => {
  const query = Object.entries(search)
    .flatMap(([key, value]) => (value === undefined ? [] : [`${key}=${encodeURIComponent(value)}`]))
    .join("&")

  return query === "" ? path : `${path}?${query}`
}

type CommentSearch = { tab?: "comments"; comment?: string }

/**
 * The pages of the web app that push notifications and emails link to, relative to its origin.
 * `apps/web` checks each one against its routes.
 */
export const webPaths = {
  media: (mediaId: string, search: CommentSearch = {}) => withSearch(`/media/${mediaId}`, search),
  chapter: (chapterId: string, search: { comment?: string } = {}) =>
    withSearch(`/chapters/${chapterId}`, search),
  group: (groupId: string, search: CommentSearch = {}) => withSearch(`/groups/${groupId}`, search),
  user: (username: string, search: { tab?: "comments" | "achievements"; comment?: string } = {}) =>
    withSearch(`/users/${encodeURIComponent(username)}`, search),
  list: (listId: string) => `/lists/${listId}`,
  rankings: (search: { period: "week" | "month" }) => withSearch("/rankings", search),
  notifications: (search: { category?: "activity" | "moderation" } = {}) =>
    withSearch("/notifications", search),
  /** Marks the notification read, then goes on to `to`. */
  openNotification: (id: string, to: string) => withSearch("/notifications/open", { id, to }),
  invitations: () => "/dashboard/invitations",
}
