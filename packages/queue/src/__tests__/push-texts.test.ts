import { ACHIEVEMENT_KEYS, LOCALES } from "@taiyomoe/db"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import z from "zod"
import { PUSH_TEXTS } from "../push-texts"

// The worker's image leaves apps/web out, so the push texts cannot read its messages at runtime.
const readWebMessages = (locale: string) =>
  z
    .record(z.string(), z.unknown())
    .parse(
      JSON.parse(
        readFileSync(
          join(import.meta.dirname, "../../../../apps/web/messages", `${locale}.json`),
          "utf8",
        ),
      ),
    )
const messageId = (key: string) =>
  `achievement_${key.replaceAll(/([A-Z]|\d+)/g, (part) => `_${part.toLowerCase()}`)}`

describe("PUSH_TEXTS", () => {
  it.each(LOCALES)("names achievements as the web app does in %s", (locale) => {
    const messages = readWebMessages(locale)

    expect(PUSH_TEXTS[locale].achievements).toEqual(
      Object.fromEntries(ACHIEVEMENT_KEYS.map((key) => [key, messages[messageId(key)]])),
    )
  })
})
