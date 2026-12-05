import type { NotificationEvents } from "@taiyomoe/cache/notification-events"
import {
  chapterAudit,
  chapterUploadAudit,
  commentImageAudit,
  mangaDexSyncAudit,
  rankingAudit,
  systemActor,
} from "@taiyomoe/audit"
import {
  chapterUploadJob,
  closeRankingPeriods,
  defineJob,
  defineQueue,
  drainNotificationOutbox,
  failStaleMangaDexSyncs,
  mangaDexSyncJob,
  publishScheduledChapters,
  purgeNotifications,
  reapOrphanCommentImages,
  reapStaleChapterUploads,
  type runMangaDexSync,
  sendPendingPushes,
} from "@taiyomoe/queue"
import { drainSearchOutbox } from "@taiyomoe/search"
import { audit } from "evlog"

export type WorkerDeps = Parameters<typeof runMangaDexSync>[0] &
  Parameters<typeof drainSearchOutbox>[0] &
  Parameters<typeof sendPendingPushes>[0] & { notificationEvents: NotificationEvents }

const maintenanceActor = systemActor("chapter-maintenance-worker")
const commentMaintenanceActor = systemActor("comment-maintenance-worker")
const mangaDexSyncActor = systemActor("mangadex-sync-worker")
const rankingActor = systemActor("ranking-worker")
const chapterMaintenance = defineQueue("chapter-maintenance")
const searchMaintenance = defineQueue("search-maintenance")
const commentMaintenance = defineQueue("comment-maintenance")
const notificationMaintenance = defineQueue("notification-maintenance")
const rankingMaintenance = defineQueue("ranking-maintenance")

/** Every job the worker runs. */
export const JOBS = [
  chapterUploadJob,
  mangaDexSyncJob,
  defineJob({
    queue: chapterMaintenance,
    name: "reap-stale-uploads",
    schedule: { pattern: "0 * * * *" },
    run: async (deps: WorkerDeps) => {
      const { abandonedChapters, tasks } = await reapStaleChapterUploads(deps)

      for (const { id, mediaId } of abandonedChapters) {
        audit(
          chapterUploadAudit.ABANDON({
            actor: maintenanceActor,
            target: { id, mediaId },
            outcome: "success",
            reason: "PAGES_MISSING",
          }),
        )
      }

      for (const { id, ...task } of tasks) {
        audit(
          chapterUploadAudit.REAP({
            actor: maintenanceActor,
            target: { id, ...task },
            outcome: "success",
          }),
        )
      }
    },
  }),
  defineJob({
    queue: chapterMaintenance,
    name: "publish-scheduled-chapters",
    schedule: { every: 60_000 },
    run: async (deps: WorkerDeps) => {
      const { chapters, awardedUserIds } = await publishScheduledChapters(deps)

      await deps.notificationEvents.publish(awardedUserIds)

      for (const { id, mediaId } of chapters) {
        audit(
          chapterAudit.PUBLISH({
            actor: maintenanceActor,
            target: { id, mediaId },
            outcome: "success",
          }),
        )
      }
    },
  }),
  defineJob({
    queue: chapterMaintenance,
    name: "fail-stale-mangadex-syncs",
    schedule: { every: 15 * 60_000 },
    run: async (deps: WorkerDeps) => {
      const failed = await failStaleMangaDexSyncs({
        ...deps,
        getJobState: (syncId) => mangaDexSyncJob.queue.get().getJobState(syncId),
      })

      for (const { id, mediaId, jobState } of failed) {
        audit(
          mangaDexSyncAudit.PROCESS({
            actor: mangaDexSyncActor,
            target: { id, mediaId },
            outcome: "failure",
            reason: `STALLED (job ${jobState})`,
          }),
        )
      }
    },
  }),
  defineJob({
    queue: searchMaintenance,
    name: "drain-search-outbox",
    schedule: { every: 60_000 },
    run: async (deps: WorkerDeps) => {
      await drainSearchOutbox(deps, { limit: Number.POSITIVE_INFINITY })
    },
  }),
  defineJob({
    queue: commentMaintenance,
    name: "reap-orphan-comment-images",
    schedule: { pattern: "30 * * * *" },
    run: async (deps: WorkerDeps) => {
      const reaped = await reapOrphanCommentImages(deps)

      for (const { id, uploaderId } of reaped) {
        audit(
          commentImageAudit.REAP({
            actor: commentMaintenanceActor,
            target: { id, uploaderId },
            outcome: "success",
          }),
        )
      }
    },
  }),
  defineJob({
    queue: notificationMaintenance,
    name: "drain-notification-outbox",
    schedule: { every: 10_000 },
    run: async (deps: WorkerDeps) => {
      const { userIds } = await drainNotificationOutbox(deps)

      await deps.notificationEvents.publish(userIds)
      await sendPendingPushes(deps)
    },
  }),
  defineJob({
    queue: notificationMaintenance,
    name: "send-pushes",
    schedule: { every: 5000 },
    run: async (deps: WorkerDeps) => {
      await sendPendingPushes(deps)
    },
  }),
  defineJob({
    queue: notificationMaintenance,
    name: "purge-notifications",
    schedule: { pattern: "15 4 * * *" },
    run: async (deps: WorkerDeps) => {
      await purgeNotifications(deps)
    },
  }),
  defineJob({
    queue: rankingMaintenance,
    name: "close-ranking-periods",
    // Periods end at UTC midnight: a short repeat closes them soon after, and catches up after downtime.
    schedule: { every: 10 * 60_000 },
    run: async (deps: WorkerDeps) => {
      const closed = await closeRankingPeriods(deps)

      for (const { id, kind, startsAt, endsAt, results, points, achievements } of closed) {
        audit(
          rankingAudit.PERIOD_CLOSE({
            actor: rankingActor,
            target: { id, kind, startsAt, endsAt, results, points, achievements },
            outcome: "success",
          }),
        )
      }

      await deps.notificationEvents.publish([...new Set(closed.flatMap(({ userIds }) => userIds))])
    },
  }),
]
