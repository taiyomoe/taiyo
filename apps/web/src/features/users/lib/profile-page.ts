export const PROFILE_TABS = [
  "profile",
  "stats",
  "achievements",
  "uploads",
  "lists",
  "comments",
  "reviews",
] as const

export type ProfileTab = (typeof PROFILE_TABS)[number]

export const PROFILE_UPLOADS_PER_PAGE = 10

/**
 * How many placeholder cards a paginated tab shows while its page loads: as many as the profile's
 * count says the page will hold, so the list doesn't grow or collapse when the cards arrive. The
 * count can include items the reader's content filter hides, so it's an upper bound.
 */
export const skeletonCount = (total: number, page: number, perPage: number) =>
  Math.min(perPage, Math.max(1, total - (page - 1) * perPage))
