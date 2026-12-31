import type { ChildProcess } from "node:child_process"
import { existsSync } from "node:fs"
import { join } from "node:path"
import { isOnPath, startCommand, stopCommand } from "./command.ts"
import { readEnvFile, repoRoot, requireEnvValue } from "./env-file.ts"

const TUNNEL_URL = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/
const TUNNEL_TIMEOUT_MS = 60_000
const NOT_INSTALLED =
  "cloudflared is not installed. See https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"
const children: ChildProcess[] = []
const shutdown = (code: number) => {
  for (const child of children) {
    if (child.pid !== undefined && child.exitCode === null) {
      stopCommand(child.pid)
    }
  }

  process.exit(code)
}
const openTunnel = (port: string) =>
  new Promise<string>((resolveUrl, reject) => {
    const child = startCommand(
      "cloudflared",
      ["tunnel", "--no-autoupdate", "--url", `http://localhost:${port}`],
      { stdio: "pipe" },
    )

    children.push(child)

    const timer = setTimeout(() => {
      reject(new Error(`cloudflared gave no URL for port ${port} within 60s`))
    }, TUNNEL_TIMEOUT_MS)
    const onOutput = (chunk: Buffer) => {
      const url = TUNNEL_URL.exec(chunk.toString())?.[0]

      if (url !== undefined) {
        clearTimeout(timer)
        resolveUrl(url)
      }
    }

    child.stdout?.on("data", onOutput)
    child.stderr?.on("data", onOutput)
    child.once("error", (error: NodeJS.ErrnoException) => {
      clearTimeout(timer)
      reject(error.code === "ENOENT" ? new Error(NOT_INSTALLED) : error)
    })
    child.once("exit", (code) => {
      clearTimeout(timer)
      const error = new Error(`cloudflared for port ${port} exited with code ${code}`)

      reject(error)
      console.error(`\u001B[31m${error.message}\u001B[0m`)
      shutdown(1)
    })
  })

process.once("SIGINT", () => shutdown(130))
process.once("SIGTERM", () => shutdown(143))

try {
  const rootEnvPath = join(repoRoot, ".env")

  if (!existsSync(rootEnvPath)) {
    throw new Error("No .env yet. Run `pnpm bootstrap` first.")
  }

  // Checked up front: on Windows cloudflared starts through cmd.exe, which reports a missing
  // command as a plain exit code 1 rather than the ENOENT a direct spawn gives.
  if (!isOnPath("cloudflared")) {
    throw new Error(NOT_INSTALLED)
  }

  const root = readEnvFile(rootEnvPath)
  const apiEnvPath = join(repoRoot, "apps/api/.env")
  const webEnvPath = join(repoRoot, "apps/web/.env")
  const imagesPath = new URL(requireEnvValue(readEnvFile(apiEnvPath), "S3_PUBLIC_URL", apiEnvPath))
    .pathname
  const webEnv = readEnvFile(webEnvPath)

  for (const key of ["IMAGES_PORT", "RUSTFS_PORT", "S3_BUCKET_NAME"]) {
    requireEnvValue(webEnv, key, webEnvPath)
  }

  const [webUrl, apiUrl] = await Promise.all([
    openTunnel(requireEnvValue(root, "WEB_PORT", rootEnvPath)),
    openTunnel(requireEnvValue(root, "API_PORT", rootEnvPath)),
  ])

  console.log(`
\u001B[1mTunnels are up.\u001B[0m The web app reaches the API, images and uploads through
its own origin, so sign-in, covers and uploading all work.

  Web       ${webUrl}
  API docs  ${apiUrl}/docs
`)

  const dev = startCommand("pnpm", ["run", "dev", "--ui=stream"], {
    cwd: repoRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_API_URL: `${webUrl}/_api`,
      VITE_BETTER_AUTH_URL: webUrl,
      S3_PUBLIC_URL: `${webUrl}/_images${imagesPath}`,
      S3_PRESIGN_ENDPOINT: webUrl,
    },
  })

  children.push(dev)
  dev.once("exit", (code) => shutdown(code ?? 0))
} catch (error: unknown) {
  console.error(`\u001B[31m${error instanceof Error ? error.message : String(error)}\u001B[0m`)
  shutdown(1)
}
