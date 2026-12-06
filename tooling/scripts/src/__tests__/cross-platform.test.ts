import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { z } from "zod"
import { captureCommand, isOnPath, resolveCommand, samePath } from "../command.ts"
import { writeEnvValues } from "../env-file.ts"

const root = join(import.meta.dirname, "../../../..")

describe("resolveCommand", () => {
  it("runs the command directly outside Windows", () => {
    expect(resolveCommand("pnpm", ["-F", "@taiyomoe/db", "kysely"], "linux")).toEqual({
      file: "pnpm",
      args: ["-F", "@taiyomoe/db", "kysely"],
      shell: false,
    })
  })

  it("hands Windows one quoted line for cmd.exe, so .cmd shims start", () => {
    expect(resolveCommand("pnpm", ["-F", "@taiyomoe/db", "a b", 'say "hi"'], "win32")).toEqual({
      file: 'pnpm -F @taiyomoe/db "a b" "say \\"hi\\""',
      args: [],
      shell: true,
    })
  })
})

describe("captureCommand", () => {
  it("starts pnpm on this platform", () => {
    expect(captureCommand("pnpm", ["--version"])).toMatch(/^\d+\.\d+\.\d+/)
  })
})

describe("isOnPath", () => {
  it("finds node and not a made-up command", () => {
    expect(isOnPath("node")).toBe(true)
    expect(isOnPath("taiyo-no-such-command")).toBe(false)
  })
})

describe("samePath", () => {
  it("matches what git prints for a Windows worktree", () => {
    expect(samePath("C:/Users/dev/taiyo", "c:\\Users\\dev\\taiyo", "win32")).toBe(true)
    expect(samePath("C:/Users/dev/taiyo", "C:\\Users\\dev\\other", "win32")).toBe(false)
  })

  it("stays case-sensitive outside Windows", () => {
    expect(samePath("/home/dev/taiyo/", "/home/dev/taiyo", "linux")).toBe(true)
    expect(samePath("/home/dev/Taiyo", "/home/dev/taiyo", "linux")).toBe(false)
  })
})

describe("writeEnvValues", () => {
  const dirs: string[] = []

  afterEach(() => {
    for (const dir of dirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it("keeps the CRLF line endings of a file saved on Windows", () => {
    const dir = mkdtempSync(join(tmpdir(), "taiyo-env-"))
    const path = join(dir, ".env")

    dirs.push(dir)
    writeFileSync(path, 'PORT="3000"\r\nAPI_PORT="3002"\r\n')

    expect(writeEnvValues(path, { PORT: "3010", WEB_PORT: "3020" })).toEqual(["PORT", "WEB_PORT"])
    expect(readFileSync(path, "utf8")).toBe('PORT="3010"\r\nAPI_PORT="3002"\r\nWEB_PORT="3020"\r\n')
  })
})

// pnpm runs scripts through cmd.exe on Windows and sh elsewhere: only syntax both read works.
const POSIX_ONLY = [
  { pattern: /;/, reason: "`;` chains commands in sh only; use `&&`" },
  { pattern: /'/, reason: 'cmd.exe keeps single quotes in the argument; use none, or `"`' },
  { pattern: /\b(?:rm|cp|mv|mkdir|cat|export)\s/, reason: "not a cmd.exe command; use node" },
  { pattern: /(?:^|\s)[A-Z_]+=\S+\s/, reason: "cmd.exe has no inline env vars" },
]
const manifestSchema = z.object({ scripts: z.record(z.string(), z.string()).default({}) })
const posixOnlyIn = ([name, script]: [string, string]) => {
  // Whatever sits inside double quotes is one argument to both shells.
  const unquoted = script.replaceAll(/"[^"]*"/g, '""')

  return POSIX_ONLY.filter(({ pattern }) => pattern.test(unquoted)).map(
    ({ reason }) => `${name}: ${reason}`,
  )
}
const manifests = [
  "package.json",
  ...["apps", "packages", "tooling"].flatMap((dir) =>
    readdirSync(join(root, dir), { withFileTypes: true })
      .filter(
        (entry) => entry.isDirectory() && existsSync(join(root, dir, entry.name, "package.json")),
      )
      .map((entry) => `${dir}/${entry.name}/package.json`),
  ),
]

describe("package scripts", () => {
  it.each(manifests)("%s uses syntax cmd.exe and sh both run", (path) => {
    const { scripts } = manifestSchema.parse(JSON.parse(readFileSync(join(root, path), "utf8")))

    expect(Object.entries(scripts).flatMap(posixOnlyIn)).toEqual([])
  })
})
