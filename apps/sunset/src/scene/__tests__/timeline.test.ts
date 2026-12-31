import { describe, expect, it } from "vitest"
import { sunsetAt } from "../timeline"

const seconds = Array.from({ length: 1200 }, (_, tenth) => tenth / 10)

describe("sunsetAt", () => {
  it("only ever takes the sun down, from clear of the horizon to fully under it", () => {
    const altitudes = seconds.map((second) => sunsetAt(second).altitude)

    expect(altitudes[0]).toBeGreaterThan(1)
    expect(altitudes.at(-1)).toBeLessThan(-1.1)
    expect(altitudes.every((altitude, i) => altitude <= (altitudes[i - 1] ?? Infinity))).toBe(true)
  })

  it("never jumps from one moment to the next", () => {
    const biggestStep = (key: keyof ReturnType<typeof sunsetAt>) =>
      Math.max(
        ...seconds
          .slice(1)
          .map((second) => Math.abs(sunsetAt(second)[key] - sunsetAt(second - 0.1)[key])),
      )

    expect(biggestStep("altitude")).toBeLessThan(0.02)
    expect(biggestStep("day")).toBeLessThan(0.02)
    expect(biggestStep("night")).toBeLessThan(0.02)
  })

  it("ends on a night that keeps a glow on the horizon", () => {
    const { day, night, afterglow } = sunsetAt(3600)

    expect(day).toBe(0)
    expect(night).toBe(1)
    expect(afterglow).toBeGreaterThan(0)
  })
})
