import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { z } from "zod"
import { paraglideOptions as maintenanceParaglide } from "../../../../apps/maintenance/paraglide.config"
import { paraglideOptions as webParaglide } from "../../../../apps/web/paraglide.config"

const root = join(import.meta.dirname, "../../../..")
const read = (path: string) => readFileSync(join(root, path), "utf8")
const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean)
const clientEnvSchemas = [
  "apps/web/src/env/client.ts",
  "apps/maintenance/src/env/schema.ts",
  "packages/auth/src/env/client.ts",
]
const manifestScripts = z.object({ scripts: z.record(z.string(), z.string()) })
const skillFiles = (dir: string) =>
  git("ls-files", dir).map((path) => ({
    path: path.slice(dir.length),
    content: read(path),
  }))

describe("tracked files", () => {
  it("include no symlinks", () => {
    // Git for Windows checks symlinks out as text files holding the target path (core.symlinks
    // defaults to false), so a symlinked skill or config silently disappears there.
    expect(git("ls-files", "-s").filter((line) => line.startsWith("120000 "))).toEqual([])
  })
})

describe("agent skills", () => {
  it("are the same in .agents/skills and .claude/skills", () => {
    // Codex and other agents read .agents/skills, while Claude Code reads only .claude/skills.
    const agents = skillFiles(".agents/skills/")

    expect(agents.length).toBeGreaterThan(0)
    expect(skillFiles(".claude/skills/")).toEqual(agents)
  })
})

describe("docker-compose.yml", () => {
  it("publishes every port on 127.0.0.1 only", () => {
    const published = [...read("docker-compose.yml").matchAll(/^\s+- "([^"]*:\d+)"$/gm)].map(
      ([, mapping]) => mapping,
    )

    expect(published.length).toBeGreaterThan(0)
    expect(published.filter((mapping) => mapping?.startsWith("127.0.0.1:") !== true)).toEqual([])
  })
})

describe.each([
  ["web", webParaglide],
  ["maintenance", maintenanceParaglide],
])("apps/%s compile:messages", (app, { strategy }) => {
  it("compiles with the strategy its Vite plugin uses", () => {
    // The type-check and every tool outside Vite read the CLI output, so a different strategy there
    // checks a runtime the app does not ship.
    const command = manifestScripts.parse(JSON.parse(read(`apps/${app}/package.json`))).scripts[
      "compile:messages"
    ]

    expect(
      command
        ?.match(/--strategy((?: [A-Za-z]+)+)/)?.[1]
        ?.trim()
        .split(" "),
    ).toEqual(strategy)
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
