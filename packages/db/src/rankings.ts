import { type QueryCreator, sql } from "kysely"
import type { DB } from "./database"
import { isBannedSql } from "./moderation"

export const RANKING_PERIOD_KINDS = ["DAY", "WEEK", "MONTH"] as const

export type RankingPeriodKind = (typeof RANKING_PERIOD_KINDS)[number]

/** The periods `readerTotals` keeps a reader's credited chapters for: all time adds to the closed kinds. */
export type ReaderTotalKind = RankingPeriodKind | "ALL"

/** Where the all-time period of `readerTotals` starts: the `timestamp '1970-01-01'` its trigger writes. */
export const ALL_TIME_START = new Date(0)

const DAY_MS = 86_400_000

/**
 * When the UTC calendar period of `kind` containing `date` starts: midnight, Monday or the 1st, as
 * `date_trunc` in the `readerTotals` trigger.
 */
export const getRankingPeriodStart = (kind: RankingPeriodKind, date: Date) => {
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())

  if (kind === "DAY") {
    return new Date(day)
  }

  if (kind === "WEEK") {
    return new Date(day - ((date.getUTCDay() + 6) % 7) * DAY_MS)
  }

  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1))
}

/** When the period of `kind` starting at `start` ends, which is when the next one starts. */
export const getRankingPeriodEnd = (kind: RankingPeriodKind, start: Date) => {
  if (kind === "DAY") {
    return new Date(start.getTime() + DAY_MS)
  }

  if (kind === "WEEK") {
    return new Date(start.getTime() + 7 * DAY_MS)
  }

  return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
}

/** How many readers a closed period keeps, and how many the live rankings show. */
export const RANKING_SIZE = 10

/**
 * Every non-banned reader with at least one credited chapter in the period of `kind` starting at
 * `startsAt`, with their credited chapters and pages and when they reached that total, aliased
 * `totals`.
 */
export const selectReaderTotals = (
  db: QueryCreator<DB>,
  { kind, startsAt }: { kind: ReaderTotalKind; startsAt: Date },
) =>
  db
    .selectFrom("readerTotals as totals")
    .innerJoin("users", "users.id", "totals.userId")
    .where("totals.kind", "=", kind)
    .where("totals.startsAt", "=", startsAt)
    .where(sql<boolean>`not (${isBannedSql("users")})`)

/**
 * The readers ranking order: most credited chapters, then most credited pages, then whoever
 * reached their total first, then user ID.
 */
export const READER_ORDER = sql`"totals"."chapters" desc, "totals"."pages" desc, "totals"."lastAt" asc, "totals"."userId" asc`
