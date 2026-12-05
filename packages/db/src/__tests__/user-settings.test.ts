import {
  DummyDriver,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
} from "kysely"
import { describe, expect, it } from "vitest"
import { DEFAULT_USER_SETTINGS, userSettingsSchema } from "../user-settings"
import { userSettingSql } from "../user-settings-sql"

const db = new Kysely<unknown>({
  dialect: {
    createAdapter: () => new PostgresAdapter(),
    createDriver: () => new DummyDriver(),
    createIntrospector: (kysely) => new PostgresIntrospector(kysely),
    createQueryCompiler: () => new PostgresQueryCompiler(),
  },
})

describe("userSettingsSchema", () => {
  it("fills in the settings never saved", () => {
    expect(userSettingsSchema.parse({ showLibrary: false })).toEqual({
      ...DEFAULT_USER_SETTINGS,
      showLibrary: false,
    })
  })

  it("reads an invalid saved value as its default", () => {
    expect(
      userSettingsSchema.parse({ contentRating: [], latestUpdatesLayout: "MASONRY" }),
    ).toMatchObject({
      contentRating: ["NORMAL", "SUGGESTIVE"],
      latestUpdatesLayout: "LIST",
    })
  })

  it("keeps the content ratings in canonical order", () => {
    expect(userSettingsSchema.parse({ contentRating: ["NSFW", "NORMAL"] }).contentRating).toEqual([
      "NORMAL",
      "NSFW",
    ])
  })
})

describe("userSettingSql", () => {
  it("reads a boolean setting, falling back on its default", () => {
    const query = userSettingSql("notifyReplies", "u").compile(db)

    expect(query.sql).toBe(`coalesce(("u"."settings" ->> 'notifyReplies')::boolean, $1)`)
    expect(query.parameters).toEqual([true])
  })

  it("reads a JSON setting, falling back on its default", () => {
    const query = userSettingSql("contentRating").compile(db)

    expect(query.sql).toBe(`coalesce("settings" -> 'contentRating', $1::jsonb)`)
    expect(query.parameters).toEqual([`["NORMAL","SUGGESTIVE"]`])
  })
})
