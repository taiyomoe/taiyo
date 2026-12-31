import { describe, expect, it } from "vitest"
import {
  hasOneMainTitle,
  hasUniqueTitles,
  mediaLinksSchema,
  normalizeMediaEdit,
  sameValue,
  titleKey,
} from "../media-edit"

const STAFF_A = "6f1d3c2b-8a4e-4f7a-9c1d-2e5b7a9c0d34"
const STAFF_B = "0ca1627e-95dd-4118-892a-f144adf02256"
const title = (value: string, language: "en" | "ja", isMainTitle = false) => ({
  title: value,
  language,
  isAcronym: false,
  isMainTitle,
})

describe("normalizeMediaEdit", () => {
  it("ranks titles main first, then by language, keeping the order within a language", () => {
    const { titles } = normalizeMediaEdit({
      titles: [
        title("ワンパンマン", "ja"),
        title(" One-Punch Man ", "en"),
        title("One Punch Man", "en", true),
        title("OPM", "en"),
      ],
    })

    expect(titles?.map((t) => t.title)).toEqual([
      "One Punch Man",
      "One-Punch Man",
      "OPM",
      "ワンパンマン",
    ])
  })

  it("gives the same titles whatever the order of the language blocks", () => {
    const main = title("One Punch Man", "en", true)
    const before = normalizeMediaEdit({
      titles: [main, title("OPM", "en"), title("ワンパンマン", "ja")],
    })
    const after = normalizeMediaEdit({
      titles: [main, title("ワンパンマン", "ja"), title("OPM", "en")],
    })

    expect(sameValue(before.titles, after.titles)).toBe(true)
  })

  it("still sees a reorder within a language", () => {
    const main = title("One Punch Man", "en", true)
    const before = normalizeMediaEdit({
      titles: [main, title("OPM", "en"), title("One-Punch Man", "en")],
    })
    const after = normalizeMediaEdit({
      titles: [main, title("One-Punch Man", "en"), title("OPM", "en")],
    })

    expect(sameValue(before.titles, after.titles)).toBe(false)
  })

  it("trims the synopsis and drops empty entries", () => {
    expect(normalizeMediaEdit({ synopsis: { en: " A hero. ", fr: "  " } }).synopsis).toEqual({
      en: "A hero.",
    })
  })

  it("sorts and deduplicates staff credits", () => {
    const { staffs } = normalizeMediaEdit({
      staffs: [
        { staffId: STAFF_B, role: "AUTHOR" },
        { staffId: STAFF_A, role: "ARTIST" },
        { staffId: STAFF_B, role: "AUTHOR" },
      ],
    })

    expect(staffs).toEqual([
      { staffId: STAFF_A, role: "ARTIST" },
      { staffId: STAFF_B, role: "AUTHOR" },
    ])
  })

  it("writes dates as UTC ISO strings", () => {
    expect(normalizeMediaEdit({ startDate: "2009-06-03", endDate: null })).toEqual({
      startDate: "2009-06-03T00:00:00.000Z",
      endDate: null,
    })
  })

  it("leaves out the fields the edit does not have", () => {
    expect(normalizeMediaEdit({ type: "MANGA" })).toEqual({ type: "MANGA" })
  })
})

describe("sameValue", () => {
  it("ignores the order of object keys", () => {
    expect(sameValue({ anilist: 1, mangaDex: STAFF_A }, { mangaDex: STAFF_A, anilist: 1 })).toBe(
      true,
    )
  })

  it("treats a missing value as null", () => {
    expect(sameValue(undefined, null)).toBe(true)
    expect(sameValue(null, "2009-06-03T00:00:00.000Z")).toBe(false)
  })
})

describe("title rules", () => {
  it("needs exactly one main title", () => {
    expect(hasOneMainTitle([title("A", "en", true), title("B", "ja")])).toBe(true)
    expect(hasOneMainTitle([title("A", "en"), title("B", "ja")])).toBe(false)
    expect(hasOneMainTitle([title("A", "en", true), title("B", "ja", true)])).toBe(false)
  })

  it("lists a title once per language, ignoring case and surrounding spaces", () => {
    expect(titleKey(title(" One Punch Man ", "en"))).toBe("en:one punch man")
    expect(hasUniqueTitles([title("OPM", "en"), title("OPM", "ja")])).toBe(true)
    expect(hasUniqueTitles([title("OPM", "en"), title("opm ", "en")])).toBe(false)
  })
})

describe("mediaLinksSchema", () => {
  it("accepts a raw MangaDex ID and rejects a MangaDex URL", () => {
    expect(mediaLinksSchema.safeParse({ mangaDex: STAFF_B }).success).toBe(true)
    expect(
      mediaLinksSchema.safeParse({ mangaDex: `https://mangadex.org/title/${STAFF_B}` }).success,
    ).toBe(false)
  })

  it("only accepts http URLs that fit the length limit", () => {
    expect(mediaLinksSchema.safeParse({ kitsu: "https://kitsu.app/manga/1" }).success).toBe(true)
    expect(mediaLinksSchema.safeParse({ kitsu: "ftp://kitsu.app/manga/1" }).success).toBe(false)
    expect(
      mediaLinksSchema.safeParse({ kitsu: `https://kitsu.app/${"a".repeat(5000)}` }).success,
    ).toBe(false)
  })
})
