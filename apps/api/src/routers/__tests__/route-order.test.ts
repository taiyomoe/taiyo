import type { Hono } from "hono"
import { readdirSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { describe, expect, it } from "vitest"

type Route = Hono["routes"][number]

const isHono = (value: unknown): value is Hono =>
  typeof value === "object" && value !== null && "routes" in value && "fetch" in value
// Whether `pattern` (an earlier route) would also answer a request for `path` (a later one).
const matches = (pattern: string, path: string) => {
  const patternParts = pattern.split("/")
  const pathParts = path.split("/")

  if (patternParts.length !== pathParts.length) {
    return false
  }

  return patternParts.every((part, index) => {
    const target = pathParts[index] ?? ""

    if (!part.startsWith(":")) {
      return part === target
    }

    const constraint = /\{(.+)\}$/.exec(part)?.[1]

    return (
      target !== "" &&
      !target.startsWith(":") &&
      (constraint === undefined || new RegExp(`^${constraint}$`).test(target))
    )
  })
}
const findShadowed = (routes: Route[]) => {
  const handlers = routes.filter(({ method }) => method !== "ALL")
  const conflicts = handlers.flatMap((later, index) =>
    handlers
      .slice(0, index)
      .filter(
        (earlier) =>
          earlier.method === later.method &&
          earlier.path !== later.path &&
          matches(earlier.path, later.path),
      )
      .map((earlier) => `${later.method} ${later.path} is shadowed by ${earlier.path}`),
  )

  // Every middleware of a route is its own entry, so one conflict shows up once per middleware.
  return [...new Set(conflicts)]
}
const loadRouters = async () => {
  // @taiyomoe/s3 reads it at import time, and the unit project skips env validation.
  process.env.S3_PUBLIC_URL ??= "https://images.example.com/bucket/"

  const directory = join(import.meta.dirname, "..")
  const files = readdirSync(directory).filter((file) => file.endsWith("-router.ts"))
  const loaded = await Promise.all(
    files.map(async (file) => {
      const exports: unknown = await import(pathToFileURL(join(directory, file)).href)

      return Object.values(exports ?? {})
        .filter(isHono)
        .map((router) => [file, router] as const)
    }),
  )

  return loaded.flat()
}
const routers = await loadRouters()

describe("routers", () => {
  it("finds every router", () => {
    expect(routers.length).toBeGreaterThan(10)
  })

  // Hono runs matching handlers in registration order: GET /:id registered above GET /latest
  // answers /latest with id = "latest", which then fails its UUID check.
  it.each(routers)(
    "%s registers static paths before the parameter routes that would swallow them",
    (_file, router) => {
      expect(findShadowed(router.routes)).toEqual([])
    },
  )
})
