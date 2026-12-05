import { isTagKey } from "@taiyomoe/config"
import {
  isMediaLanguage,
  isSupportedLanguage,
  MEDIA_LINK_KEYS,
  type MediaEditField,
  type MediaLink,
} from "@taiyomoe/db/constants"
import {
  hasOneMainTitle,
  hasUniqueTitles,
  mediaLinksSchema,
  normalizeMediaEdit,
  sameValue,
} from "@taiyomoe/schemas/media-edit"
import type {
  MediaEditChanges,
  MediaEditView,
} from "@/features/media-suggestions/api/media-suggestions"
import { m } from "@/paraglide/messages"

export type MediaEditDraft = { [K in MediaEditField]-?: Exclude<MediaEditView[K], undefined> }

export type MediaEditTitle = MediaEditDraft["titles"][number]

export type MediaEditStaff = MediaEditDraft["staffs"][number]

export const FIELD_LABELS: Record<MediaEditField, () => string> = {
  titles: m.media_edit_field_titles,
  synopsis: m.media_edit_field_synopsis,
  type: m.media_info_type,
  status: m.media_info_status,
  source: m.media_info_source,
  demography: m.media_info_demography,
  countryOfOrigin: m.media_info_country,
  contentRating: m.media_info_content_rating,
  startDate: m.media_edit_field_start_date,
  endDate: m.media_edit_field_end_date,
  tags: m.media_edit_field_tags,
  links: m.media_info_links,
  staffs: m.media_edit_field_staffs,
}

export const toDraft = (view: MediaEditView) =>
  ({
    titles: view.titles ?? [],
    synopsis: view.synopsis ?? {},
    type: view.type ?? "MANGA",
    status: view.status ?? "RELEASING",
    source: view.source ?? "ORIGINAL",
    demography: view.demography ?? "SHOUNEN",
    countryOfOrigin: view.countryOfOrigin ?? "JAPAN",
    contentRating: view.contentRating ?? "NORMAL",
    startDate: view.startDate ?? null,
    endDate: view.endDate ?? null,
    tags: view.tags ?? [],
    links: view.links ?? {},
    staffs: view.staffs ?? [],
  }) satisfies MediaEditDraft

const cleanSynopsis = (synopsis: MediaEditDraft["synopsis"]) =>
  Object.fromEntries(
    Object.entries(synopsis).flatMap(([language, text]) =>
      text === undefined || text.trim() === "" ? [] : [[language, text.trim()]],
    ),
  )
const cleanLinks = (links: MediaEditDraft["links"]) =>
  Object.fromEntries(
    Object.entries(links).filter(([, value]) => value !== undefined && value !== ""),
  )

export const toChanges = (draft: MediaEditDraft, fields: readonly MediaEditField[]) => {
  const has = (field: MediaEditField) => fields.includes(field)

  return {
    ...(has("titles")
      ? {
          titles: draft.titles.flatMap(({ language, ...t }) =>
            isMediaLanguage(language) ? [{ ...t, language, title: t.title.trim() }] : [],
          ),
        }
      : {}),
    ...(has("synopsis") ? { synopsis: cleanSynopsis(draft.synopsis) } : {}),
    ...(has("type") ? { type: draft.type } : {}),
    ...(has("status") ? { status: draft.status } : {}),
    ...(has("source") ? { source: draft.source } : {}),
    ...(has("demography") ? { demography: draft.demography } : {}),
    ...(has("countryOfOrigin") ? { countryOfOrigin: draft.countryOfOrigin } : {}),
    ...(has("contentRating") ? { contentRating: draft.contentRating } : {}),
    ...(has("startDate") ? { startDate: draft.startDate } : {}),
    ...(has("endDate") ? { endDate: draft.endDate } : {}),
    ...(has("tags")
      ? {
          tags: draft.tags.flatMap(({ key, isSpoiler }) =>
            isTagKey(key) ? [{ key, isSpoiler }] : [],
          ),
        }
      : {}),
    ...(has("links") ? { links: cleanLinks(draft.links) } : {}),
    ...(has("staffs")
      ? { staffs: draft.staffs.map(({ staffId, role }) => ({ staffId, role })) }
      : {}),
  } satisfies MediaEditChanges
}

/** Whether the API would see no change between the two drafts in this field. */
export const sameField = (field: MediaEditField, a: MediaEditDraft, b: MediaEditDraft) =>
  sameValue(
    normalizeMediaEdit(toChanges(a, [field]))[field],
    normalizeMediaEdit(toChanges(b, [field]))[field],
  )

export const getTitlesError = (titles: readonly MediaEditTitle[]) => {
  if (titles.some((title) => title.title.trim() === "")) {
    return m.media_edit_titles_empty()
  }

  if (titles.some((title) => !isMediaLanguage(title.language))) {
    return m.media_edit_titles_language()
  }

  if (!hasOneMainTitle(titles)) {
    return m.media_edit_titles_main()
  }

  return hasUniqueTitles(titles) ? null : m.media_edit_titles_duplicate()
}

export const getLinkError = (key: MediaLink, value: string | number | undefined) => {
  if (value === undefined || value === "" || typeof value === "number") {
    return null
  }

  if (mediaLinksSchema.shape[key].safeParse(value).success) {
    return null
  }

  return key === "mangaDex" ? m.media_edit_link_uuid() : m.media_edit_link_url()
}

export const getFieldsError = (draft: MediaEditDraft, fields: readonly MediaEditField[]) =>
  (fields.includes("titles") ? getTitlesError(draft.titles) : null) ??
  (fields.includes("synopsis") &&
  Object.keys(cleanSynopsis(draft.synopsis)).some((language) => !isSupportedLanguage(language))
    ? m.media_edit_synopsis_language()
    : null) ??
  (fields.includes("links")
    ? (MEDIA_LINK_KEYS.map((key) => getLinkError(key, draft.links[key])).find(
        (error) => error !== null,
      ) ?? null)
    : null)
