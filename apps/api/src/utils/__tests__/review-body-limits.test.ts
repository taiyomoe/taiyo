import { config } from "@taiyomoe/config"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const migrations = join(import.meta.dirname, "../../../../../packages/db/src/migrations")

describe("review body limits", () => {
  it("match the latest mediaReviews_body_check constraint", () => {
    // The API and the composer read config; Postgres enforces the CHECK. Change one, migrate the other.
    const checks = readdirSync(migrations)
      .sort()
      .flatMap((file) => [
        ...readFileSync(join(migrations, file), "utf8").matchAll(
          /mediaReviews_body_check[^`]*`char_length\("body"\) BETWEEN (\d+) AND (\d+)`/g,
        ),
      ])
    const latest = checks.at(-1)

    expect(latest).toBeDefined()
    expect([Number(latest?.[1]), Number(latest?.[2])]).toEqual([
      config.reviews.minBodyLength,
      config.reviews.maxBodyLength,
    ])
  })
})
