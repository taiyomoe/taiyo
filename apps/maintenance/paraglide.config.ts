import type { paraglideVitePlugin } from "@inlang/paraglide-js"
import { fileURLToPath } from "node:url"

// Shared by this app's vite.config.ts and the root vitest config, so tests run the runtime the app
// ships. The compile:messages script passes the same strategy; a test keeps them in sync.
export const paraglideOptions = {
  project: fileURLToPath(new URL("project.inlang", import.meta.url)),
  outdir: fileURLToPath(new URL("src/paraglide", import.meta.url)),
  strategy: ["cookie", "preferredLanguage", "baseLocale"],
} satisfies Parameters<typeof paraglideVitePlugin>[0]
