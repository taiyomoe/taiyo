import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { z } from "zod"

const root = join(import.meta.dirname, "../../../..")
const read = (path: string) => readFileSync(join(root, path), "utf8")
const clientEnvSchemas = [
  "apps/web/src/env/client.ts",
  "apps/maintenance/src/env/schema.ts",
  "packages/auth/src/env/client.ts",
]

describe("docker-compose.yml", () => {
  it("publishes every port on 127.0.0.1 only", () => {
    const published = [...read("docker-compose.yml").matchAll(/^\s+- "([^"]*:\d+)"$/gm)].map(
      ([, mapping]) => mapping,
    )

    expect(published.length).toBeGreaterThan(0)
    expect(published.filter((mapping) => mapping?.startsWith("127.0.0.1:") !== true)).toEqual([])
  })
})

describe("turbo.json", () => {
  it("registers every VITE_ key of the client env schemas in globalEnv", () => {
    // Vite inlines VITE_ keys at build time, so Turbo has to hash them or its cache serves stale builds.
    const { globalEnv } = z
      .object({ globalEnv: z.array(z.string()) })
      .parse(JSON.parse(read("turbo.json")))
    const keys = clientEnvSchemas.flatMap((path) => read(path).match(/\bVITE_\w+/g) ?? [])

    expect(keys.length).toBeGreaterThan(0)
    expect(keys.filter((key) => !globalEnv.includes(key))).toEqual([])
  })
})
