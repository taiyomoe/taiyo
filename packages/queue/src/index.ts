import { reapOrphanCommentImages } from "./comment-image-reaper"
import {
  buildDataExport,
  expireDataExports,
  failDataExport,
  getDataExportFileName,
} from "./data-export/archive"
import {
  DATA_EXPORT_BUILD_JOB,
  type DataExportJobData,
  type DataExportProducer,
  dataExportProducer,
  dataExportQueue,
} from "./data-export/queue"
import { defineJob, defineQueue, startJobs } from "./job"
import {
  failStaleMangaDexSyncs,
  type MangaDexSyncJobData,
  type MangaDexSyncProducer,
  mangaDexSyncJob,
  runMangaDexSync,
} from "./mangadex-sync"
import { drainNotificationOutbox, purgeNotifications } from "./notifier"
import { type ChapterUploadProducer, chapterUploadJob, processChapterUpload } from "./processor"
import { publishScheduledChapters } from "./publisher"
import {
  createWebPushSender,
  getVapidPublicKey,
  isExpiredPushStatus,
  type PushMessage,
  type PushSender,
  sendPendingPushes,
} from "./push"
import { isPushServiceEndpoint } from "./push-service"
import { PUSH_TEXTS } from "./push-texts"
import { closeRankingPeriods, RANKING_REWARD_POINTS } from "./rankings"
import { reapStaleChapterUploads } from "./reaper"
import { chapterUploadManifestSchema } from "./types"

export {
  buildDataExport,
  chapterUploadJob,
  chapterUploadManifestSchema,
  closeRankingPeriods,
  createWebPushSender,
  DATA_EXPORT_BUILD_JOB,
  dataExportProducer,
  dataExportQueue,
  defineJob,
  defineQueue,
  drainNotificationOutbox,
  expireDataExports,
  failDataExport,
  failStaleMangaDexSyncs,
  getDataExportFileName,
  getVapidPublicKey,
  isExpiredPushStatus,
  isPushServiceEndpoint,
  mangaDexSyncJob,
  PUSH_TEXTS,
  publishScheduledChapters,
  purgeNotifications,
  reapOrphanCommentImages,
  reapStaleChapterUploads,
  sendPendingPushes,
  startJobs,
}

export type {
  ChapterUploadProducer,
  DataExportJobData,
  DataExportProducer,
  MangaDexSyncProducer,
  PushSender,
}

/** @internal Exported for its tests. */
export { processChapterUpload, RANKING_REWARD_POINTS, runMangaDexSync }

/** @internal Exported for its tests. */
export type { MangaDexSyncJobData, PushMessage }
