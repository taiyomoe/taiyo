import {
  createMangaDexClient,
  type MangaDexChapter,
  type MangaDexClient,
  type MangaDexCover,
  type MangaDexGroup,
  mangaDexCoverUrl,
  MangaDexNotFoundError,
} from "./client"
import {
  CHAPTER_LANGUAGES,
  toChapterNumber,
  toChapterTitle,
  toContentRating,
  toExternalUrl,
  toGroupValues,
  toMangaDexLanguage,
  toMediaDemography,
  toMediaLanguage,
  toMediaLinks,
  toMediaStatus,
  toStaffLinks,
  toSupportedLanguage,
  toTagKey,
  toVolume,
} from "./mappings"

export {
  CHAPTER_LANGUAGES,
  createMangaDexClient,
  mangaDexCoverUrl,
  MangaDexNotFoundError,
  toChapterNumber,
  toChapterTitle,
  toContentRating,
  toExternalUrl,
  toGroupValues,
  toMangaDexLanguage,
  toMediaDemography,
  toMediaLanguage,
  toMediaLinks,
  toMediaStatus,
  toStaffLinks,
  toSupportedLanguage,
  toTagKey,
  toVolume,
}

export type { MangaDexChapter, MangaDexClient, MangaDexCover, MangaDexGroup }
