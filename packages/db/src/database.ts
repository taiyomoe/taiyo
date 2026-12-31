import type { Account } from "./models/account-model"
import type { AuditLog } from "./models/audit-log-model"
import type { Banner } from "./models/banner-model"
import type { BlockedCommentImage } from "./models/blocked-comment-image-model"
import type { ChapterGroup } from "./models/chapter-group-model"
import type { Chapter } from "./models/chapter-model"
import type { CommentImageFavorite } from "./models/comment-image-favorite-model"
import type { CommentImage } from "./models/comment-image-model"
import type { CommentImageUsage } from "./models/comment-image-usage-model"
import type { Comment } from "./models/comment-model"
import type { CommentReport } from "./models/comment-report-model"
import type { CommentRevision } from "./models/comment-revision-model"
import type { CommentThread } from "./models/comment-thread-model"
import type { CommentVote } from "./models/comment-vote-model"
import type { Cover } from "./models/cover-model"
import type { DataExport } from "./models/data-export-model"
import type { FeaturedMedia } from "./models/featured-media-model"
import type { GroupCreationRequest } from "./models/group-creation-request-model"
import type { GroupFollow } from "./models/group-follow-model"
import type { GroupInvitation } from "./models/group-invitation-model"
import type { GroupMembership } from "./models/group-membership-model"
import type { Group } from "./models/group-model"
import type { GroupOwnershipRequest } from "./models/group-ownership-request-model"
import type { GroupReport } from "./models/group-report-model"
import type { MangaDexSyncItem } from "./models/mangadex-sync-item-model"
import type { MangaDexSync } from "./models/mangadex-sync-model"
import type { Media } from "./models/media-model"
import type { MediaRating } from "./models/media-rating-model"
import type { MediaRatingStats } from "./models/media-rating-stats-model"
import type { MediaReview } from "./models/media-review-model"
import type { MediaReviewReport } from "./models/media-review-report-model"
import type { MediaReviewVote } from "./models/media-review-vote-model"
import type { MediaStaff } from "./models/media-staff-model"
import type { MediaSuggestion } from "./models/media-suggestion-model"
import type { NotificationActor } from "./models/notification-actor-model"
import type { Notification } from "./models/notification-model"
import type { NotificationOutboxEntry } from "./models/notification-outbox-model"
import type { PageBookmark } from "./models/page-bookmark-model"
import type { PageReport } from "./models/page-report-model"
import type { PushSubscription } from "./models/push-subscription-model"
import type { RankingPeriod } from "./models/ranking-period-model"
import type { RankingResult } from "./models/ranking-result-model"
import type { ReaderTotal } from "./models/reader-total-model"
import type { ReadingReward } from "./models/reading-reward-model"
import type { SearchOutboxEntry } from "./models/search-outbox-model"
import type { Session } from "./models/session-model"
import type { ShopPurchase } from "./models/shop-purchase-model"
import type { Staff } from "./models/staff-model"
import type { Task } from "./models/task-model"
import type { Title } from "./models/title-model"
import type { TwoFactor } from "./models/two-factor-model"
import type { UserAchievement } from "./models/user-achievement-model"
import type { UserCosmetic } from "./models/user-cosmetic-model"
import type { UserFollow } from "./models/user-follow-model"
import type { UserHistory } from "./models/user-history-model"
import type { UserLibraryEntry } from "./models/user-library-entry-model"
import type { UserListItem } from "./models/user-list-item-model"
import type { UserList } from "./models/user-list-model"
import type { UserListVote } from "./models/user-list-vote-model"
import type { User } from "./models/user-model"
import type { UserProfile } from "./models/user-profile-model"
import type { UserReport } from "./models/user-report-model"
import type { Verification } from "./models/verification-model"

export type DB = {
  accounts: Account
  auditLogs: AuditLog
  banners: Banner
  chapterGroups: ChapterGroup
  chapters: Chapter
  blockedCommentImages: BlockedCommentImage
  commentImageFavorites: CommentImageFavorite
  commentImageUsages: CommentImageUsage
  commentImages: CommentImage
  commentReports: CommentReport
  commentRevisions: CommentRevision
  commentThreads: CommentThread
  commentVotes: CommentVote
  comments: Comment
  covers: Cover
  dataExports: DataExport
  featuredMedias: FeaturedMedia
  groupCreationRequests: GroupCreationRequest
  groupFollows: GroupFollow
  groupInvitations: GroupInvitation
  groupMemberships: GroupMembership
  groupOwnershipRequests: GroupOwnershipRequest
  groupReports: GroupReport
  groups: Group
  mangaDexSyncItems: MangaDexSyncItem
  mangaDexSyncs: MangaDexSync
  mediaRatingStats: MediaRatingStats
  mediaRatings: MediaRating
  mediaReviewReports: MediaReviewReport
  mediaReviewVotes: MediaReviewVote
  mediaReviews: MediaReview
  mediaStaffs: MediaStaff
  mediaSuggestions: MediaSuggestion
  medias: Media
  notificationOutbox: NotificationOutboxEntry
  notificationActors: NotificationActor
  notifications: Notification
  pageBookmarks: PageBookmark
  pageReports: PageReport
  pushSubscriptions: PushSubscription
  rankingPeriods: RankingPeriod
  rankingResults: RankingResult
  readerTotals: ReaderTotal
  readingRewards: ReadingReward
  searchOutbox: SearchOutboxEntry
  sessions: Session
  shopPurchases: ShopPurchase
  staffs: Staff
  tasks: Task
  titles: Title
  twoFactors: TwoFactor
  userAchievements: UserAchievement
  userCosmetics: UserCosmetic
  userFollows: UserFollow
  userHistories: UserHistory
  userLibraryEntries: UserLibraryEntry
  userListItems: UserListItem
  userLists: UserList
  userListVotes: UserListVote
  userProfiles: UserProfile
  userReports: UserReport
  users: User
  verifications: Verification
}
