export const config = {
  auth: {
    username: {
      regex: /^[a-zA-Z0-9_.]{3,30}$/,
      minLength: 3,
      maxLength: 30,
    },
    displayName: {
      // Words of letters, numbers, dots and underscores separated by single ASCII spaces: other
      // whitespace or runs of spaces would render like another user's name.
      regex: /^(?=.{3,30}$)[a-zA-Z0-9_.]+(?: [a-zA-Z0-9_.]+)*$/,
      minLength: 3,
      maxLength: 30,
    },
    password: {
      minLength: 8,
      maxLength: 50,
    },
    sessionFreshAgeSeconds: 24 * 60 * 60,
    deleteAccountLinkTtlSeconds: 60 * 60,
  },
  images: {
    maxSizeBytes: 10 * 1024 * 1024,
    maxFilesPerRequest: 10,
    quality: 85,
    chapterPageQuality: 82,
    maxChapterPageSizeBytes: 15 * 1024 * 1024,
    // Pixels decoded per page: a few kilobytes of flat colour can otherwise decode to sharp's
    // default limit of 268 megapixels. Long webtoon strips stay well under it.
    maxChapterPageDecodedPixels: 40_000_000,
    maxChapterPages: 500,
    // Covers, banners, staff photos, avatars and profile banners: pixels decoded across every
    // frame, and pixels produced across every frame of a cropped output.
    maxDecodedPixels: 60_000_000,
    maxFrames: 300,
    uploadUrlTtlSeconds: 600,
    stagingExpiryDays: 3,
    staleUploadReapHours: 24,
  },
  comments: {
    maxTextLength: 2000,
    maxImages: 4,
    maxImageSizeBytes: 8 * 1024 * 1024,
    maxImageDimension: 4096,
    maxImageFrames: 300,
    maxImageDecodedPixels: 60_000_000,
    maxStillOutputDimension: 1920,
    maxAnimatedOutputDimension: 640,
    imageQuality: 80,
    animatedImageQuality: 75,
    maxFavoriteImages: 500,
    orphanImageHours: 24,
    blockedImageHammingDistance: 5,
    maxReportDetailsLength: 500,
    perPage: 20,
    repliesPerPage: 10,
    previewReplies: 3,
  },
  notifications: {
    drainBatchSize: 50,
    maxChapterAgeDays: 7,
    readRetentionDays: 90,
    unreadRetentionDays: 365,
    pushBatchSize: 100,
    pushConcurrency: 20,
    pushMaxAgeMinutes: 60,
    pushTtlSeconds: 24 * 60 * 60,
    maxPushSubscriptions: 10,
    activityPushDelayMinutes: 5,
    maxBulkIds: 100,
  },
  ratings: {
    minScore: 1,
    maxScore: 10,
    // Bayesian prior: a title scores as if it already had `priorWeight` ratings of `priorMean`.
    // Raise priorWeight if small titles get brigaded. The score is stored in the search documents,
    // so changing either needs a reindex.
    priorWeight: 25,
    priorMean: 7,
    minCountForAverage: 5,
  },
  reviews: {
    minBodyLength: 200,
    maxBodyLength: 10_000,
    maxReportDetailsLength: 500,
    perPage: 10,
  },
  dataExports: {
    cooldownHours: 24,
    expiryDays: 7,
    downloadUrlTtlSeconds: 60,
    // A build still pending after this was lost with its job: the reaper marks it failed.
    staleAfterHours: 2,
    pageSize: 500,
  },
  reports: {
    /** The points a reporter earns when the moderation team acts on their report. */
    rewardPoints: 10,
  },
  lists: {
    maxItems: 500,
    maxPerUser: 100,
    previewCovers: 4,
  },
  mangaDex: {
    recentSyncs: 10,
  },
  input: {
    maxNameLength: 200,
    maxChapterTitleLength: 200,
    maxVolumeLength: 50,
    maxUrlLength: 500,
    maxDescriptionLength: 5000,
    maxSynopsisLength: 10000,
    maxChapterGroups: 10,
    maxPendingChapters: 100,
    maxReviewBatch: 100,
    maxBulkBatch: 100,
    maxReviewNoteLength: 2000,
    maxMediaTitles: 50,
    maxMediaTags: 100,
    maxMediaStaffs: 50,
    maxFeaturedMedias: 20,
    maxPendingSuggestions: 100,
    // Issues a 422 carries: enough to fix a request, while one issue per bad array element would
    // grow the response with the request.
    maxValidationIssues: 10,
  },
} as const

export { tags } from "./tags"

export * from "./tag-keys"

export * from "./ratings"
