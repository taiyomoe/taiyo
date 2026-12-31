import { describe, expect, it } from "vitest"
import {
  getLinkError,
  type MediaEditDraft,
  sameField,
  toDraft,
} from "@/features/media-suggestions/lib/media-edit-model"

const STAFF_ID = "6f1d3c2b-8a4e-4f7a-9c1d-2e5b7a9c0d34"
const base: MediaEditDraft = toDraft({
  titles: [
    { title: "One Punch Man", language: "en", isMainTitle: true, isAcronym: false },
    { title: "OPM", language: "en", isMainTitle: false, isAcronym: true },
    { title: "ワンパンマン", language: "ja", isMainTitle: false, isAcronym: false },
  ],
  staffs: [{ staffId: STAFF_ID, role: "AUTHOR", name: "ONE" }],
})

describe("sameField", () => {
  it("sees no change when a title only moves to another language block", () => {
    const [main, acronym, japanese] = base.titles

    if (main === undefined || acronym === undefined || japanese === undefined) {
      throw new Error("Expected three titles")
    }

    expect(sameField("titles", base, { ...base, titles: [main, japanese, acronym] })).toBe(true)
  })

  it("puts the main title first wherever it is listed", () => {
    const [main, acronym, japanese] = base.titles

    if (main === undefined || acronym === undefined || japanese === undefined) {
      throw new Error("Expected three titles")
    }

    expect(sameField("titles", base, { ...base, titles: [acronym, main, japanese] })).toBe(true)
  })

  it("sees a reorder within a language", () => {
    const [main, acronym, japanese] = base.titles

    if (main === undefined || acronym === undefined || japanese === undefined) {
      throw new Error("Expected three titles")
    }

    const other = { ...acronym, title: "One-Punch Man", isAcronym: false }
    const before = { ...base, titles: [main, other, acronym, japanese] }

    expect(sameField("titles", before, { ...base, titles: [main, acronym, other, japanese] })).toBe(
      false,
    )
  })

  it("sees no change when a staff credit is listed twice", () => {
    expect(sameField("staffs", base, { ...base, staffs: [...base.staffs, ...base.staffs] })).toBe(
      true,
    )
  })

  it("ignores spaces around the synopsis", () => {
    expect(
      sameField(
        "synopsis",
        { ...base, synopsis: { en: "A hero." } },
        { ...base, synopsis: { en: " A hero. ", fr: "" } },
      ),
    ).toBe(true)
  })
})

describe("getLinkError", () => {
  it("validates links the way the API does", () => {
    expect(getLinkError("mangaDex", "0ca1627e-95dd-4118-892a-f144adf02256")).toBeNull()
    expect(getLinkError("mangaDex", "https://mangadex.org/title/1")).not.toBeNull()
    expect(getLinkError("kitsu", "https://kitsu.app/manga/1")).toBeNull()
    expect(getLinkError("kitsu", `https://kitsu.app/${"a".repeat(600)}`)).not.toBeNull()
  })
})
