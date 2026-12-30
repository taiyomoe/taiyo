import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// The hook keeps the dismissal at module level, so each test loads it afresh, like a new visit.
const visit = async () => {
  vi.resetModules()

  const { useClosureNotice } = await import("../use-closure-notice")

  return renderHook(() => useClosureNotice())
}

describe("useClosureNotice", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it("shows the notice until it is dismissed, then keeps it hidden on the next visits", async () => {
    const first = await visit()

    expect(first.result.current.visible).toBe(true)

    act(() => {
      first.result.current.dismiss()
    })

    expect(first.result.current.visible).toBe(false)
    expect((await visit()).result.current.visible).toBe(false)
  })

  it("still hides the notice for the visit when the browser blocks storage", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })

    const { result } = await visit()

    act(() => {
      result.current.dismiss()
    })

    expect(result.current.visible).toBe(false)
  })
})
