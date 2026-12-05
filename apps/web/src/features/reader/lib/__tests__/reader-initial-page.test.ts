import { describe, expect, it } from "vitest"
import { getInitialPage } from "../reader-initial-page"

const pages = [{ id: "a" }, { id: "b" }, { id: "c" }]
const stoppedOnB = { pageId: "b", completed: false }

describe("getInitialPage", () => {
  it("opens the requested page over the saved one, within the chapter", () => {
    expect(getInitialPage({ pages, requestedPage: 1, history: stoppedOnB, resume: true })).toBe(0)
    expect(getInitialPage({ pages, requestedPage: 3, history: null, resume: true })).toBe(2)
    expect(getInitialPage({ pages, requestedPage: 99, history: null, resume: true })).toBe(2)
  })

  it("resumes where you stopped when the setting is on", () => {
    expect(
      getInitialPage({ pages, requestedPage: undefined, history: stoppedOnB, resume: true }),
    ).toBe(1)
  })

  it("starts from the first page when the setting is off", () => {
    expect(
      getInitialPage({ pages, requestedPage: undefined, history: stoppedOnB, resume: false }),
    ).toBe(0)
  })

  it("starts from the first page when there is nothing to resume", () => {
    for (const history of [
      null,
      { pageId: "b", completed: true },
      { pageId: null, completed: false },
      { pageId: "gone", completed: false },
    ]) {
      expect(getInitialPage({ pages, requestedPage: undefined, history, resume: true })).toBe(0)
    }
  })
})
