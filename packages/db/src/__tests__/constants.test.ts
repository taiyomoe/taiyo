import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import z from "zod"
import { LOCALES } from "../constants"

const inlangSettingsSchema = z.object({ locales: z.array(z.string()) })

describe("LOCALES", () => {
  it.each(["web", "maintenance"])("lists the locales the %s app translates into", (app) => {
    const url = new URL(`../../../../apps/${app}/project.inlang/settings.json`, import.meta.url)
    const { locales } = inlangSettingsSchema.parse(JSON.parse(readFileSync(url, "utf8")))

    expect(new Set(locales)).toEqual(new Set(LOCALES))
  })
})
