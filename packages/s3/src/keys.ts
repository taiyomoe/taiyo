import { env } from "./env"

// Every object key in the bucket is built here. Code that sweeps a prefix (the staging expiry
// rule, deleting a media, discarding a half-imported chapter) relies on this layout.

export const getMediaPrefix = (mediaId: string) => `medias/${mediaId}/`

export const getCoverKey = (mediaId: string, coverId: string, extension: string) =>
  `${getMediaPrefix(mediaId)}covers/${coverId}.${extension}`

export const getBannerKey = (mediaId: string, bannerId: string, extension: string) =>
  `${getMediaPrefix(mediaId)}banners/${bannerId}.${extension}`

export const getChapterPagesPrefix = (mediaId: string, chapterId: string) =>
  `${getMediaPrefix(mediaId)}chapters/${chapterId}/`

export const getChapterPageKey = (mediaId: string, chapterId: string, pageId: string) =>
  `${getChapterPagesPrefix(mediaId, chapterId)}${pageId}.jpg`

/** Where chapter pages wait between their upload and their processing. */
export const STAGING_PREFIX = "staging/"

export const getStagingPageKey = (chapterId: string, uploadId: string, index: number) =>
  `${STAGING_PREFIX}chapters/${chapterId}/${uploadId}/${index}`

export const getStaffImageKey = (staffId: string, imageId: string, extension: string) =>
  `staffs/${staffId}/${imageId}.${extension}`

const getAvatarsPrefix = (userId: string) => `users/${userId}/avatars/`

export const getAvatarKey = (userId: string, imageId: string, extension: string) =>
  `${getAvatarsPrefix(userId)}${imageId}.${extension}`

export const getProfileBannerKey = (userId: string, imageId: string, extension: string) =>
  `users/${userId}/banners/${imageId}.${extension}`

export const getGroupPrefix = (groupId: string) => `groups/${groupId}/`

export const getGroupLogoKey = (groupId: string, imageId: string, extension: string) =>
  `${getGroupPrefix(groupId)}logos/${imageId}.${extension}`

export const getGroupBannerKey = (groupId: string, imageId: string, extension: string) =>
  `${getGroupPrefix(groupId)}banners/${imageId}.${extension}`

export const getCommentImageKey = (imageId: string) => `comment-images/${imageId}.webp`

// In the private bucket: the expiry rule sweeps this prefix.
export const DATA_EXPORTS_PREFIX = "data-exports/"

export const getDataExportKey = (userId: string, exportId: string) =>
  `${DATA_EXPORTS_PREFIX}${userId}/${exportId}.zip`

export const S3_PUBLIC_BASE = env.S3_PUBLIC_URL.replace(/\/+$/, "")

export const getPublicImageUrl = (key: string) => `${S3_PUBLIC_BASE}/${key}`

export const getCoverUrl = (mediaId: string, coverId: string, extension: string) =>
  getPublicImageUrl(getCoverKey(mediaId, coverId, extension))

export const getBannerUrl = (mediaId: string, bannerId: string, extension: string) =>
  getPublicImageUrl(getBannerKey(mediaId, bannerId, extension))

/**
 * The key of the user's avatar when `image` is one uploaded to the bucket, or null. `users.image`
 * holds a full URL, which can also be one the Discord or Google sign-in stored.
 */
export const getOwnedAvatarKey = (userId: string, image: string | null) => {
  const prefix = `${S3_PUBLIC_BASE}/`

  return image?.startsWith(`${prefix}${getAvatarsPrefix(userId)}`) === true
    ? image.slice(prefix.length)
    : null
}
