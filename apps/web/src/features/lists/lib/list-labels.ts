import { CONTENT_RATINGS } from "@taiyomoe/db/constants"
import { isSingular } from "@/lib/plural"
import { m } from "@/paraglide/messages"

export const ALL_CONTENT_RATINGS = [...CONTENT_RATINGS]

export const formatTitleCount = (count: number) =>
  isSingular(count) ? m.lists_titles_count_one({ count }) : m.lists_titles_count({ count })
