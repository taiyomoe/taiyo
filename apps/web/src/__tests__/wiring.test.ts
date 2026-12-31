import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const web = join(import.meta.dirname, "../..")
const read = (path: string) => readFileSync(join(web, path), "utf8")
const listFiles = (directory: string): string[] =>
  readdirSync(join(web, directory), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(join(directory, entry.name))
      : [join(directory, entry.name).replaceAll("\\", "/")],
  )

describe("apps/web wiring", () => {
  it("runs tanstackStart() before viteReact()", () => {
    // In the other order route generation and server-function compilation break.
    const config = read("vite.config.ts")
    const start = config.indexOf("tanstackStart(")
    const react = config.indexOf("viteReact(")

    expect(start).toBeGreaterThan(-1)
    expect(react).toBeGreaterThan(start)
  })

  it("keeps verbatimModuleSyntax off", () => {
    // TanStack Start: with it on, server-only modules leak into the client bundle.
    expect(read("tsconfig.json")).toMatch(/"verbatimModuleSyntax":\s*false/)
  })

  it("declares the same StyleX CSS layers as the maintenance app", () => {
    // The base layer must lose to component styles in every app that renders @taiyomoe/ui.
    const layers = (config: string) => /useCSSLayers:\s*(\{[^}]*\})/.exec(config)?.[1]
    const own = layers(read("vite.config.ts"))

    expect(own).toBeDefined()
    expect(layers(read("../maintenance/vite.config.ts"))).toBe(own)
  })

  it("lists every page that draws its own Open Graph card in CARD_ROUTES", () => {
    // A page missing from the list also gets the site-wide og:video, and Discord plays the sun.
    const cardRoutes = /CARD_ROUTES[^=]*=\s*\[([^\]]*)\]/.exec(
      read("src/features/og/lib/og-meta.ts"),
    )?.[1]
    const pages = listFiles("src/routes")
      .filter((file) => read(file).includes("pageOgMeta("))
      .map((file) => ({
        file,
        id: /createFileRoute\("([^"]+)"\)/.exec(read(file))?.[1],
      }))

    expect(cardRoutes).toBeDefined()
    expect(pages.length).toBeGreaterThan(0)
    expect(
      pages.filter(({ id }) => id === undefined || cardRoutes?.includes(`"${id}"`) !== true),
    ).toEqual([])
  })
})
