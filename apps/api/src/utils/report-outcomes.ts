import { config } from "@taiyomoe/config"
import { sql } from "@taiyomoe/db"
import { type Notice, type NotifyContext, notify } from "./notifications/notify"

type ReportPayload = Extract<Notice, { type: "REPORT_REVIEWED" }>["payload"]

/**
 * Tells each reporter how the moderation team closed their report. A report the team acted on
 * earns its reporter `config.reports.rewardPoints`, told in the notification; a moderator closing
 * their own report earns nothing and hears nothing.
 */
export const settleReports = async (
  context: NotifyContext,
  closed: ReadonlyArray<{ reporterId: string; payload: ReportPayload }>,
) => {
  const notices = closed
    .filter(({ reporterId }) => reporterId !== context.user.id)
    .map(
      ({ reporterId, payload }) =>
        ({
          type: "REPORT_REVIEWED",
          userId: reporterId,
          payload:
            payload.outcome === "RESOLVED"
              ? { ...payload, points: config.reports.rewardPoints }
              : payload,
        }) satisfies Notice,
    )
  const rewards = new Map<string, number>()

  for (const { userId, payload } of notices) {
    if (payload.points !== undefined) {
      rewards.set(userId, (rewards.get(userId) ?? 0) + payload.points)
    }
  }

  for (const [userId, points] of rewards) {
    await context.db
      .insertInto("userProfiles")
      .values({ userId, points })
      .onConflict((oc) =>
        oc
          .column("userId")
          .doUpdateSet({ points: sql<number>`"userProfiles"."points" + ${points}` }),
      )
      .execute()
  }

  await notify(context, notices)
}
