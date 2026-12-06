import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { parseEnv } from "node:util"

export const repoRoot = resolve(import.meta.dirname, "../../..")

export type EnvValues = Record<string, string>

export const readEnvFile = (path: string): EnvValues =>
  existsSync(path)
    ? Object.fromEntries(
        Object.entries(parseEnv(readFileSync(path, "utf8"))).filter(
          (entry): entry is [string, string] => entry[1] !== undefined,
        ),
      )
    : {}

export const requireEnvValue = (values: EnvValues, key: string, path: string) => {
  const value = values[key]

  if (value === undefined || value === "") {
    throw new Error(`${key} is missing from ${path}. Run \`pnpm bootstrap\` to regenerate it.`)
  }

  return value
}

// The `cli` script preloads apps/api/.env, so a key missing from the given file would silently keep its local dev value.
export const loadEnvFileAlone = (path: string, requiredKeys: readonly string[]) => {
  if (!existsSync(path)) {
    throw new Error(`No env file at ${path}.`)
  }

  const values = readEnvFile(path)
  const missing = requiredKeys.filter((key) => values[key] === undefined || values[key] === "")

  if (missing.length > 0) {
    throw new Error(`${path} is missing ${missing.join(", ")}.`)
  }

  for (const key of Object.keys(readEnvFile(resolve(repoRoot, "apps/api/.env")))) {
    Reflect.deleteProperty(process.env, key)
  }

  Object.assign(process.env, values)

  return values
}

export const writeEnvValues = (path: string, values: EnvValues) => {
  const content = readFileSync(path, "utf8")
  // A file saved by a Windows editor keeps its CRLF line endings.
  const eol = content.includes("\r\n") ? "\r\n" : "\n"
  const lines = content.split(/\r?\n/)
  const pending = new Map(Object.entries(values))
  const changed: string[] = []
  const next = lines.map((line) => {
    const key = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)?.[1]
    const value = key === undefined ? undefined : pending.get(key)

    if (key === undefined || value === undefined) {
      return line
    }

    pending.delete(key)
    const current = parseEnv(line)[key]

    if (current === value) {
      return line
    }

    changed.push(key)

    return `${key}="${value}"`
  })

  for (const [key, value] of pending) {
    if (next.at(-1) === "") {
      next.splice(-1, 0, `${key}="${value}"`)
    } else {
      next.push(`${key}="${value}"`)
    }

    changed.push(key)
  }

  if (changed.length > 0) {
    writeFileSync(path, next.join(eol))
  }

  return changed
}
