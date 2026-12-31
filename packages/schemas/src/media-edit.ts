import type {
  LocalizedText,
  MediaEdit,
  MediaEditStaff,
  MediaEditTitle,
  MediaTags,
} from "@taiyomoe/db"
import { config } from "@taiyomoe/config"
import { SUPPORTED_LANGUAGES } from "@taiyomoe/db/constants"
import { z } from "zod"

/** Two titles of a media cannot share this key. */
export const titleKey = (title: Pick<MediaEditTitle, "language" | "title">) =>
  `${title.language}:${title.title.trim().toLowerCase()}`

export const hasOneMainTitle = (titles: ReadonlyArray<Pick<MediaEditTitle, "isMainTitle">>) =>
  titles.filter((title) => title.isMainTitle).length === 1

export const hasUniqueTitles = (
  titles: ReadonlyArray<Pick<MediaEditTitle, "language" | "title">>,
) => new Set(titles.map(titleKey)).size === titles.length

export const httpUrlSchema = z.url({ protocol: /^https?$/ }).max(config.input.maxUrlLength)

export const mediaLinksSchema = z
  .object({
    mangaDex: z.uuid().exactOptional().meta({ description: "The ID of the media on MangaDex." }),
    anilist: z
      .int()
      .positive()
      .exactOptional()
      .meta({ description: "The ID of the media on AniList." }),
    myAnimeList: z
      .int()
      .positive()
      .exactOptional()
      .meta({ description: "The ID of the media on MyAnimeList." }),
    kuroMangas: z
      .int()
      .positive()
      .exactOptional()
      .meta({ description: "The ID of the media on Kuro Mangás." }),
    animePlanet: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the media on Anime-Planet." }),
    bookWalker: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the media on BookWalker." }),
    mangaUpdates: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the media on MangaUpdates." }),
    novelUpdates: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the media on NovelUpdates." }),
    kitsu: httpUrlSchema.exactOptional().meta({ description: "The URL of the media on Kitsu." }),
    amazon: httpUrlSchema.exactOptional().meta({ description: "The URL of the media on Amazon." }),
    eBookJapan: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the media on eBookJapan." }),
    raw: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the original raw publication." }),
    officialENTranslation: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the official English translation." }),
    officialFRTranslation: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the official French translation." }),
    officialPTBRTranslation: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the official Brazilian Portuguese translation." }),
    cdJapan: httpUrlSchema
      .exactOptional()
      .meta({ description: "The URL of the media on CDJapan." }),
  })
  .meta({
    description: "The links of the media on external sites.",
    example: {
      mangaDex: "0ca1627e-95dd-4118-892a-f144adf02256",
      anilist: 31224,
      myAnimeList: 1224,
    },
  })

export const compactSynopsis = (synopsis: LocalizedText) =>
  Object.fromEntries(
    SUPPORTED_LANGUAGES.flatMap((language) => {
      const text = synopsis[language]?.trim()

      return text === undefined || text === "" ? [] : [[language, text]]
    }),
  )

export const normalizeTags = (tags: MediaTags[]) =>
  tags.map((tag) => ({ key: tag.key, isSpoiler: tag.isSpoiler }))

/** Main title first, then by language, keeping the given order within a language. */
export const rankTitles = (titles: MediaEditTitle[]) =>
  titles
    .map((title, index) => ({ title, index }))
    .sort(
      (a, b) =>
        Number(b.title.isMainTitle) - Number(a.title.isMainTitle) ||
        (a.title.language < b.title.language ? -1 : Number(a.title.language > b.title.language)) ||
        a.index - b.index,
    )
    .map(({ title }) => ({
      title: title.title.trim(),
      language: title.language,
      isAcronym: title.isAcronym,
      isMainTitle: title.isMainTitle,
    }))

export const sortStaffs = (staffs: MediaEditStaff[]) =>
  [...new Map(staffs.map((staff) => [`${staff.role}:${staff.staffId}`, staff])).entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, staff]) => ({ staffId: staff.staffId, role: staff.role }))

/** Dates are compared and stored as UTC ISO strings, such as `2009-06-03T00:00:00.000Z`. */
const toIsoDate = (value: string | null) => (value === null ? null : new Date(value).toISOString())

export const normalizeMediaEdit = (edit: MediaEdit) => {
  const normalized: MediaEdit = { ...edit }

  if (edit.titles !== undefined) {
    normalized.titles = rankTitles(edit.titles)
  }

  if (edit.synopsis !== undefined) {
    normalized.synopsis = compactSynopsis(edit.synopsis)
  }

  if (edit.tags !== undefined) {
    normalized.tags = normalizeTags(edit.tags)
  }

  if (edit.staffs !== undefined) {
    normalized.staffs = sortStaffs(edit.staffs)
  }

  if (edit.startDate !== undefined) {
    normalized.startDate = toIsoDate(edit.startDate)
  }

  if (edit.endDate !== undefined) {
    normalized.endDate = toIsoDate(edit.endDate)
  }

  return normalized
}

const stable = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(stable)
  }

  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([key, inner]) => [key, stable(inner)]),
    )
  }

  return value
}

/** Compares two normalized field values, whatever the order of their keys. */
export const sameValue = (a: unknown, b: unknown) =>
  JSON.stringify(stable(a) ?? null) === JSON.stringify(stable(b) ?? null)
