import type { createRuntime } from "@taiyomoe/runtime"
import {
  chapterAudit,
  chapterUploadAudit,
  commentImageAudit,
  mangaDexSyncAudit,
  rankingAudit,
  systemActor,
  userExportAudit,
} from "@taiyomoe/audit"
import { config } from "@taiyomoe/config"
import { sendDataExportReadyEmail } from "@taiyomoe/emails"
import {
  buildDataExport,
  chapterUploadJob,
  closeRankingPeriods,
  DATA_EXPORT_BUILD_JOB,
  type DataExportJobData,
  dataExportQueue,
  defineJob,
  defineQueue,
  drainNotificationOutbox,
  expireDataExports,
  failDataExport,
  failStaleMangaDexSyncs,
  mangaDexSyncJob,
  publishScheduledChapters,
  purgeNotifications,
  reapOrphanCommentImages,
  reapStaleChapterUploads,
  sendPendingPushes,
} from "@taiyomoe/queue"
import { drainSearchOutbox } from "@taiyomoe/search"
import { audit, log } from "evlog"

type WorkerDeps = ReturnType<typeof createRuntime>

const maintenanceActor = systemActor("chapter-maintenance-worker")
const commentMaintenanceActor = systemActor("comment-maintenance-worker")
const mangaDexSyncActor = systemActor("mangadex-sync-worker")
const rankingActor = systemActor("ranking-worker")
const dataExportActor = systemActor("data-export-worker")
const chapterMaintenance = defineQueue("chapter-maintenance")
const searchMaintenance = defineQueue("search-maintenance")
const commentMaintenance = defineQueue("comment-maintenance")
const notificationMaintenance = defineQueue("notification-maintenance")
const rankingMaintenance = defineQueue("ranking-maintenance")
const accountMaintenance = defineQueue("account-maintenance")

/** Every job the worker runs. */
export const JOBS = [
  chapterUploadJob,
  mangaDexSyncJob,
  defineJob({
    queue: dataExportQueue,
    name: DATA_EXPORT_BUILD_JOB,
    run: async (deps: WorkerDeps, { exportId, settingsUrl }: DataExportJobData, ctx) => {
      let ready: Awaited<ReturnType<typeof buildDataExport>>

      try {
        ready = await buildDataExport(deps, { exportId })
      } catch (err) {
        if (ctx.isFinalAttempt) {
          await failDataExport(deps, exportId)
        }

        audit(
          userExportAudit.BUILD({
            actor: dataExportActor,
            target: { id: exportId },
            outcome: "failure",
            reason: err instanceof Error ? err.message : String(err),
          }),
        )

        throw err
      }

      if (ready === undefined) {
        return
      }

      audit(
        userExportAudit.BUILD({
          actor: dataExportActor,
          target: { id: exportId, userId: ready.userId, byteSize: ready.byteSize },
          outcome: "success",
        }),
      )
      // The export is ready for good: a retry would find it done and never send the email.
      await deps.notificationEvents.publish([ready.userId]).catch((err: unknown) => {
        log.error("data-export", `inbox of ${ready.userId} not refreshed: ${String(err)}`)
      })

      if (ready.email !== null && ready.email !== "") {
        await sendDataExportReadyEmail({
          to: ready.email,
          name: ready.name,
          expiresInDays: config.dataExports.expiryDays,
          url: settingsUrl,
        }).catch((err: unknown) => {
          log.error("data-export", `email for ${exportId} not sent: ${String(err)}`)
        })
      }
    },
  }),
  defineJob({
    queue: accountMaintenance,
    name: "expire-data-exports",
    schedule: { every: 15 * 60_000 },
    run: async (deps: WorkerDeps) => {
      const { expired, failed } = await expireDataExports(deps)

      for (const { id, userId } of expired) {
        audit(
          userExportAudit.EXPIRE({
            actor: dataExportActor,
            target: { id, userId },
            outcome: "success",
          }),
        )
      }

      for (const { id, userId } of failed) {
        audit(
          userExportAudit.BUILD({
            actor: dataExportActor,
            target: { id, userId },
            outcome: "failure",
            reason: `still pending after ${config.dataExports.staleAfterHours} hours`,
          }),
        )
      }
    },
  }),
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
      await sendPendingPushes({ db: deps.db, send: deps.pushSender })
    },
  }),
  defineJob({
    queue: notificationMaintenance,
    name: "send-pushes",
    schedule: { every: 5000 },
    run: async (deps: WorkerDeps) => {
      await sendPendingPushes({ db: deps.db, send: deps.pushSender })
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
