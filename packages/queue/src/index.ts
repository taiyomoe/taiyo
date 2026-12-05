import { reapOrphanCommentImages } from "./comment-image-reaper"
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
  chapterUploadJob,
  chapterUploadManifestSchema,
  closeRankingPeriods,
  createWebPushSender,
  defineJob,
  defineQueue,
  drainNotificationOutbox,
  failStaleMangaDexSyncs,
  getVapidPublicKey,
  isExpiredPushStatus,
  isPushServiceEndpoint,
  mangaDexSyncJob,
  PUSH_TEXTS,
  publishScheduledChapters,
  purgeNotifications,
  reapOrphanCommentImages,
  reapStaleChapterUploads,
  runMangaDexSync,
  sendPendingPushes,
  startJobs,
}

export type { ChapterUploadProducer, MangaDexSyncProducer, PushSender }

/** @internal Exported for its tests. */
export { processChapterUpload, RANKING_REWARD_POINTS }

/** @internal Exported for its tests. */
export type { MangaDexSyncJobData, PushMessage }
