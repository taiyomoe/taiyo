import pg from "pg"
import { describe, expect, it } from "vitest"
import { createPool } from "../pool"

const isParser = (value: unknown): value is (text: string) => unknown => typeof value === "function"

describe("createPool", () => {
  it("pins every session to UTC", async () => {
    const pool = createPool("postgres://user:pass@localhost:5432/db")

    expect(pool.options.options).toBe("-c TimeZone=UTC")
    await pool.end()
  })

  it("reads timestamps as UTC", async () => {
    const pool = createPool("postgres://user:pass@localhost:5432/db")
    const parse: unknown = pool.options.types?.getTypeParser(pg.types.builtins.TIMESTAMP, "text")

    expect(isParser(parse) && parse("2026-12-05 10:30:00.123")).toEqual(
      new Date("2026-12-05T10:30:00.123Z"),
    )
    await pool.end()
  })

  it("sends dates as UTC", async () => {
    const pool = createPool("postgres://user:pass@localhost:5432/db")

    expect(pg.defaults.parseInputDatesAsUTC).toBe(true)
    await pool.end()
  })

  it("listens for errors from idle clients", async () => {
    const pool = createPool("postgres://user:pass@localhost:5432/db")

    expect(pool.listenerCount("error")).toBe(1)
    await pool.end()
  })
})
