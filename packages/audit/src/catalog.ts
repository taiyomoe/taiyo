import { defineAuditCatalog } from "evlog"

export const authAudit = defineAuditCatalog("auth", {
  SIGN_UP: { target: "user", severity: "medium" },
  SIGN_IN: { target: "user", severity: "medium" },
  SIGN_OUT: { target: "user", severity: "low" },
  SOCIAL_SIGN_IN_START: { severity: "low" },
  MAGIC_LINK_REQUEST: { target: "user", severity: "medium" },
  EMAIL_VERIFY: { target: "user", severity: "medium" },
  VERIFICATION_EMAIL_SEND: { target: "user", severity: "low" },
  PASSWORD_RESET_REQUEST: { target: "user", severity: "high" },
  PASSWORD_RESET: { target: "user", severity: "high" },
  PASSWORD_CHANGE: { target: "user", severity: "high" },
  PASSWORD_SET: { target: "user", severity: "high" },
  PASSWORD_VERIFY: { target: "user", severity: "medium" },
  EMAIL_CHANGE: { target: "user", severity: "high", requiresChanges: true },
  SESSION_UPDATE: { target: "user", severity: "low" },
  SESSION_REVOKE: { target: "user", severity: "medium" },
  SESSIONS_REVOKE: { target: "user", severity: "medium" },
  OTHER_SESSIONS_REVOKE: { target: "user", severity: "medium" },
  ACCOUNT_LINK: { target: "user", severity: "high" },
  ACCOUNT_UNLINK: { target: "user", severity: "high" },
  TWO_FACTOR_ENABLE: { target: "user", severity: "high" },
  TWO_FACTOR_DISABLE: { target: "user", severity: "high" },
  TWO_FACTOR_VERIFY: { target: "user", severity: "medium" },
  BACKUP_CODES_GENERATE: { target: "user", severity: "high" },
  TOKEN_REFRESH: { target: "user", severity: "low" },
  ACCESS_TOKEN_READ: { target: "user", severity: "medium" },
})

export const adminAudit = defineAuditCatalog("admin", {
  USER_CREATE: { target: "user", severity: "high" },
  USER_UPDATE: { target: "user", severity: "high", requiresChanges: true },
  USER_REMOVE: { target: "user", severity: "critical" },
  ROLE_SET: { target: "user", severity: "critical", requiresChanges: true },
  USER_BAN: { target: "user", severity: "high", requiresChanges: true },
  USER_UNBAN: { target: "user", severity: "high", requiresChanges: true },
  USER_IMPERSONATE: { target: "user", severity: "critical" },
  IMPERSONATION_STOP: { target: "user", severity: "medium" },
  USER_SESSION_REVOKE: { target: "user", severity: "high" },
  USER_SESSIONS_REVOKE: { target: "user", severity: "high" },
  USER_PASSWORD_SET: { target: "user", severity: "critical" },
  USER_PROFILE_UPDATE: { target: "user", severity: "high", requiresChanges: true },
  USER_AVATAR_REMOVE: { target: "user", severity: "medium" },
  USER_BANNER_REMOVE: { target: "user", severity: "medium" },
  USER_LIST: { severity: "medium" },
  USER_GET: { target: "user", severity: "medium" },
  USER_SESSIONS_LIST: { target: "user", severity: "medium" },
  ROLE_SET_MANY: { severity: "critical", requiresChanges: true },
  POINTS_GRANT_MANY: { severity: "high", requiresChanges: true },
  COSMETIC_GRANT_MANY: { severity: "medium", requiresChanges: true },
})

export const userAudit = defineAuditCatalog("user", {
  PROFILE_UPDATE: { target: "user", severity: "medium", requiresChanges: true },
  ACCOUNT_UPDATE: { target: "user", severity: "high", requiresChanges: true },
  SETTINGS_UPDATE: { target: "user", severity: "low", requiresChanges: true },
  READER_SETTINGS_UPDATE: { target: "user", severity: "low" },
  DELETE_REQUEST: { target: "user", severity: "high" },
  DELETE: { target: "user", severity: "critical" },
  FOLLOW: { target: "user", severity: "low" },
  UNFOLLOW: { target: "user", severity: "low" },
  AVATAR_UPDATE: { target: "user", severity: "low" },
  AVATAR_REMOVE: { target: "user", severity: "low" },
  BANNER_UPDATE: { target: "user", severity: "low" },
  BANNER_REMOVE: { target: "user", severity: "low" },
  COSMETICS_UPDATE: { target: "user", severity: "low", requiresChanges: true },
})

export const userExportAudit = defineAuditCatalog("user.export", {
  REQUEST: { target: "dataExport", severity: "medium" },
  DOWNLOAD: { target: "dataExport", severity: "high" },
  BUILD: { target: "dataExport", severity: "low" },
  EXPIRE: { target: "dataExport", severity: "low" },
})

export const shopAudit = defineAuditCatalog("shop", {
  ITEM_PURCHASE: { target: "user", severity: "medium" },
  LOOT_BOX_OPEN: { target: "user", severity: "medium" },
})

export const commentAudit = defineAuditCatalog("comment", {
  CREATE: { target: "comment", severity: "low" },
  UPDATE: { target: "comment", severity: "low" },
  DELETE: { target: "comment", severity: "medium" },
  VOTE: { target: "comment", severity: "low" },
  UNVOTE: { target: "comment", severity: "low" },
  REVISIONS_LIST: { target: "comment", severity: "low" },
  DELETE_MANY: { severity: "medium" },
})

export const commentReportAudit = defineAuditCatalog("comment.report", {
  CREATE: { target: "comment", severity: "low" },
  CLOSE: { target: "commentReport", severity: "medium" },
  CLOSE_MANY: { severity: "medium" },
})

export const reviewAudit = defineAuditCatalog("review", {
  SAVE: { target: "media", severity: "low" },
  DELETE: { target: "media", severity: "low" },
  REMOVE: { target: "review", severity: "medium" },
  VOTE: { target: "review", severity: "low" },
  UNVOTE: { target: "review", severity: "low" },
})

export const reviewReportAudit = defineAuditCatalog("review.report", {
  CREATE: { target: "review", severity: "low" },
  CLOSE: { target: "reviewReport", severity: "medium" },
  CLOSE_MANY: { severity: "medium" },
})

export const commentImageAudit = defineAuditCatalog("comment.image", {
  UPLOAD: { target: "commentImage", severity: "low" },
  FAVORITE: { target: "commentImage", severity: "low" },
  UNFAVORITE: { target: "commentImage", severity: "low" },
  REMOVE: { target: "commentImage", severity: "high" },
  REAP: { target: "commentImage", severity: "low" },
})

export const mediaAudit = defineAuditCatalog("media", {
  CREATE: { target: "media", severity: "medium" },
  UPDATE: { target: "media", severity: "medium", requiresChanges: true },
  DELETE: { target: "media", severity: "high" },
  PURGE: { target: "media", severity: "critical" },
  RESTORE: { target: "media", severity: "high" },
  MERGE: { target: "media", severity: "high", requiresChanges: true },
  FEATURED_SET: { severity: "medium", requiresChanges: true },
  FLAG: { target: "media", severity: "high", requiresChanges: true, requiresReason: true },
  REINDEX: { target: "media", severity: "low" },
  UPDATE_MANY: { severity: "medium" },
  DELETE_MANY: { severity: "high" },
  RESTORE_MANY: { severity: "high" },
})

export const coverAudit = defineAuditCatalog("media.cover", {
  CREATE: { target: "media", severity: "medium" },
  UPDATE: { target: "cover", severity: "medium", requiresChanges: true },
  DELETE: { target: "cover", severity: "high" },
  SET_MAIN: { target: "cover", severity: "medium" },
  UPDATE_MANY: { severity: "medium" },
  DELETE_MANY: { severity: "high" },
})

export const bannerAudit = defineAuditCatalog("media.banner", {
  CREATE: { target: "media", severity: "medium" },
  UPDATE: { target: "banner", severity: "medium", requiresChanges: true },
  DELETE: { target: "banner", severity: "high" },
  UPDATE_MANY: { severity: "medium" },
  DELETE_MANY: { severity: "high" },
})

export const mangaDexSyncAudit = defineAuditCatalog("media.mangadex", {
  START: { target: "media", severity: "medium" },
  CANCEL: { target: "mangaDexSync", severity: "low" },
  PROCESS: { target: "mangaDexSync", severity: "medium" },
})

export const mediaSuggestionAudit = defineAuditCatalog("media.suggestion", {
  CREATE: { target: "mediaSuggestion", severity: "low" },
  UPDATE: { target: "mediaSuggestion", severity: "low" },
  WITHDRAW: { target: "mediaSuggestion", severity: "low" },
  ACCEPT: { target: "mediaSuggestion", severity: "medium", requiresChanges: true },
  REJECT: { target: "mediaSuggestion", severity: "low" },
  WITHDRAW_MANY: { severity: "low" },
  ACCEPT_MANY: { severity: "medium" },
  REJECT_MANY: { severity: "low" },
})

export const mediaStaffAudit = defineAuditCatalog("media.staff", {
  LINK: { target: "media", severity: "medium" },
  UNLINK: { target: "media", severity: "medium" },
})

export const staffAudit = defineAuditCatalog("staff", {
  CREATE: { target: "staff", severity: "medium" },
  UPDATE: { target: "staff", severity: "medium", requiresChanges: true },
  DELETE: { target: "staff", severity: "high" },
  DELETE_MANY: { severity: "high" },
})

export const chapterAudit = defineAuditCatalog("chapter", {
  CREATE: { target: "chapter", severity: "medium" },
  UPDATE: { target: "chapter", severity: "medium", requiresChanges: true },
  DELETE: { target: "chapter", severity: "high" },
  WITHDRAW: { target: "chapter", severity: "low" },
  WITHDRAW_MANY: { severity: "low" },
  PAGES_REORDER: { target: "chapter", severity: "low" },
  PUBLISH: { target: "chapter", severity: "medium" },
  UPDATE_MANY: { severity: "medium" },
  DELETE_MANY: { severity: "high" },
})

export const chapterReviewAudit = defineAuditCatalog("chapter.review", {
  APPROVE: { target: "chapter", severity: "medium" },
  REJECT: { target: "chapter", severity: "medium" },
  APPROVE_MANY: { severity: "medium" },
  REJECT_MANY: { severity: "medium" },
})

export const chapterUploadAudit = defineAuditCatalog("chapter.upload", {
  START: { target: "chapter", severity: "medium" },
  FINALIZE: { target: "chapter", severity: "medium" },
  PROCESS: { target: "task", severity: "medium" },
  REAP: { target: "task", severity: "low" },
  ABANDON: { target: "chapter", severity: "low" },
})

export const chapterGroupAudit = defineAuditCatalog("chapter.group", {
  LINK: { target: "chapter", severity: "medium" },
  UNLINK: { target: "chapter", severity: "medium" },
})

export const groupAudit = defineAuditCatalog("group", {
  CREATE: { target: "group", severity: "medium" },
  UPDATE: { target: "group", severity: "medium", requiresChanges: true },
  DELETE: { target: "group", severity: "high" },
  FOLLOW: { target: "group", severity: "low" },
  UNFOLLOW: { target: "group", severity: "low" },
  DELETE_MANY: { severity: "high" },
})

export const groupReportAudit = defineAuditCatalog("group.report", {
  CREATE: { target: "group", severity: "low" },
  REVIEW: { target: "groupReport", severity: "medium" },
  REVIEW_MANY: { severity: "medium" },
})

export const userReportAudit = defineAuditCatalog("user.report", {
  CREATE: { target: "user", severity: "low" },
  REVIEW: { target: "userReport", severity: "medium" },
  REVIEW_MANY: { severity: "medium" },
})

export const groupMemberAudit = defineAuditCatalog("group.member", {
  UPDATE: { target: "group", severity: "high", requiresChanges: true },
  REMOVE: { target: "group", severity: "high" },
  PROMOTE: { target: "group", severity: "high" },
  DEMOTE: { target: "group", severity: "high" },
  LEAVE: { target: "group", severity: "medium" },
  UPDATE_MANY: { target: "group", severity: "high", requiresChanges: true },
  REMOVE_MANY: { target: "group", severity: "high" },
})

export const groupOwnershipAudit = defineAuditCatalog("group.ownership", {
  REQUEST_CREATE: { target: "ownershipRequest", severity: "medium" },
  REQUEST_APPROVE: { target: "ownershipRequest", severity: "high" },
  REQUEST_REJECT: { target: "ownershipRequest", severity: "medium" },
  REQUEST_CANCEL: { target: "ownershipRequest", severity: "low" },
  TRANSFER: { target: "group", severity: "high" },
  REQUEST_APPROVE_MANY: { severity: "high" },
  REQUEST_REJECT_MANY: { severity: "medium" },
  REQUEST_CANCEL_MANY: { severity: "low" },
})

export const groupInvitationAudit = defineAuditCatalog("group.invitation", {
  CREATE: { target: "groupInvitation", severity: "medium" },
  CANCEL: { target: "groupInvitation", severity: "low" },
  ACCEPT: { target: "groupInvitation", severity: "medium" },
  DECLINE: { target: "groupInvitation", severity: "low" },
  ACCEPT_MANY: { severity: "medium" },
  DECLINE_MANY: { severity: "low" },
  CANCEL_MANY: { target: "group", severity: "low" },
})

export const groupCreationAudit = defineAuditCatalog("group.creation", {
  REQUEST_CREATE: { target: "groupCreationRequest", severity: "medium" },
  REQUEST_APPROVE: { target: "groupCreationRequest", severity: "high" },
  REQUEST_REJECT: { target: "groupCreationRequest", severity: "medium" },
  REQUEST_CANCEL: { target: "groupCreationRequest", severity: "low" },
  REQUEST_APPROVE_MANY: { severity: "high" },
  REQUEST_REJECT_MANY: { severity: "medium" },
  REQUEST_CANCEL_MANY: { severity: "low" },
})

export const listAudit = defineAuditCatalog("list", {
  CREATE: { target: "list", severity: "low" },
  UPDATE: { target: "list", severity: "low", requiresChanges: true },
  DELETE: { target: "list", severity: "low" },
  ITEM_ADD: { target: "list", severity: "low" },
  ITEM_MOVE: { target: "list", severity: "low" },
  ITEM_REMOVE: { target: "list", severity: "low" },
  VOTE: { target: "list", severity: "low" },
  UNVOTE: { target: "list", severity: "low" },
  DELETE_MANY: { severity: "low" },
})

export const libraryAudit = defineAuditCatalog("library", {
  ENTRY_SET: { target: "media", severity: "low" },
  ENTRY_REMOVE: { target: "media", severity: "low" },
})

export const ratingAudit = defineAuditCatalog("rating", {
  SET: { target: "media", severity: "low" },
  REMOVE: { target: "media", severity: "low" },
})

export const historyAudit = defineAuditCatalog("history", {
  CHAPTER_OPEN: { target: "chapter", severity: "low" },
  PROGRESS_UPDATE: { target: "chapter", severity: "low" },
  ENTRY_DELETE: { target: "chapter", severity: "low" },
  CHAPTER_MARK_READ: { target: "chapter", severity: "low" },
  CHAPTER_MARK_UNREAD: { target: "chapter", severity: "low" },
  MEDIA_MARK_READ: { target: "media", severity: "low" },
})

export const notificationAudit = defineAuditCatalog("notification", {
  READ: { target: "notification", severity: "low" },
  READ_ALL: { severity: "low" },
  MARK: { severity: "low" },
  DELETE: { severity: "low" },
  PUSH_SUBSCRIBE: { target: "pushSubscription", severity: "low" },
  PUSH_UNSUBSCRIBE: { target: "pushSubscription", severity: "low" },
  PUSH_TEST: { target: "pushSubscription", severity: "low" },
})

export const bookmarkAudit = defineAuditCatalog("bookmark", {
  ADD: { target: "chapter", severity: "low" },
  REMOVE: { target: "chapter", severity: "low" },
})

export const chapterReportAudit = defineAuditCatalog("chapter.report", {
  CREATE: { target: "chapter", severity: "low" },
  CLOSE: { target: "pageReport", severity: "medium" },
  CLOSE_MANY: { severity: "medium" },
})

export const rankingAudit = defineAuditCatalog("ranking", {
  PERIOD_CLOSE: { target: "rankingPeriod", severity: "medium" },
})

export const auditLogAudit = defineAuditCatalog("audit.log", {
  LIST: { severity: "medium" },
  GET: { target: "auditLog", severity: "medium" },
})

export const auditCatalogs = [
  authAudit,
  adminAudit,
  userAudit,
  userExportAudit,
  commentAudit,
  commentReportAudit,
  commentImageAudit,
  reviewAudit,
  reviewReportAudit,
  shopAudit,
  mediaAudit,
  mediaSuggestionAudit,
  coverAudit,
  bannerAudit,
  mangaDexSyncAudit,
  mediaStaffAudit,
  staffAudit,
  chapterAudit,
  chapterReviewAudit,
  chapterUploadAudit,
  chapterGroupAudit,
  groupAudit,
  groupMemberAudit,
  groupOwnershipAudit,
  groupInvitationAudit,
  groupCreationAudit,
  groupReportAudit,
  userReportAudit,
  listAudit,
  libraryAudit,
  ratingAudit,
  historyAudit,
  notificationAudit,
  bookmarkAudit,
  chapterReportAudit,
  rankingAudit,
  auditLogAudit,
]

declare module "evlog" {
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface RegisteredAuditCatalogs {
    auth: typeof authAudit
    admin: typeof adminAudit
    user: typeof userAudit
    userExport: typeof userExportAudit
    comment: typeof commentAudit
    commentReport: typeof commentReportAudit
    commentImage: typeof commentImageAudit
    shop: typeof shopAudit
    media: typeof mediaAudit
    mediaSuggestion: typeof mediaSuggestionAudit
    cover: typeof coverAudit
    banner: typeof bannerAudit
    mangaDexSync: typeof mangaDexSyncAudit
    mediaStaff: typeof mediaStaffAudit
    staff: typeof staffAudit
    chapter: typeof chapterAudit
    chapterReview: typeof chapterReviewAudit
    chapterUpload: typeof chapterUploadAudit
    chapterGroup: typeof chapterGroupAudit
    group: typeof groupAudit
    groupMember: typeof groupMemberAudit
    groupOwnership: typeof groupOwnershipAudit
    groupInvitation: typeof groupInvitationAudit
    groupCreation: typeof groupCreationAudit
    groupReport: typeof groupReportAudit
    userReport: typeof userReportAudit
    list: typeof listAudit
    library: typeof libraryAudit
    rating: typeof ratingAudit
    review: typeof reviewAudit
    reviewReport: typeof reviewReportAudit
    history: typeof historyAudit
    notification: typeof notificationAudit
    bookmark: typeof bookmarkAudit
    chapterReport: typeof chapterReportAudit
    ranking: typeof rankingAudit
    auditLog: typeof auditLogAudit
  }
}
