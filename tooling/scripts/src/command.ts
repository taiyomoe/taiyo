import { spawn, spawnSync } from "node:child_process"
import { posix, win32 } from "node:path"

const isWindows = process.platform === "win32"
const PLAIN_ARGUMENT = /^[\w@+,./:=-]+$/

/**
 * How to start `command` with `args` on this platform. Windows installs pnpm, and anything else
 * that comes from npm, as a `.cmd` shim that only a shell can run: spawning it by name fails with
 * ENOENT, and by its `.cmd` name with EINVAL. There the whole line goes to cmd.exe, with quotes
 * around any argument that needs them; elsewhere the command runs directly, with no shell between.
 *
 * @internal Exported for its tests.
 */
export const resolveCommand = (
  command: string,
  args: readonly string[],
  platform: NodeJS.Platform = process.platform,
) =>
  platform === "win32"
    ? {
        file: [command, ...args]
          .map((part) => (PLAIN_ARGUMENT.test(part) ? part : `"${part.replaceAll('"', '\\"')}"`))
          .join(" "),
        args: [],
        shell: true,
      }
    : { file: command, args: [...args], shell: false }

/** Runs a command to completion with inherited stdio, and throws if it fails. */
export const runCommand = (command: string, args: readonly string[], cwd?: string) => {
  const { file, args: fileArgs, shell } = resolveCommand(command, args)
  const result = spawnSync(file, fileArgs, { cwd, shell, stdio: "inherit" })

  if (result.error) {
    throw result.error
  }

  if (result.status !== 0) {
    throw new Error(`\`${command} ${args.join(" ")}\` exited with code ${result.status}`)
  }
}

/** Runs a command to completion and returns its trimmed stdout, and throws if it fails. */
export const captureCommand = (command: string, args: readonly string[], cwd?: string) => {
  const { file, args: fileArgs, shell } = resolveCommand(command, args)
  const result = spawnSync(file, fileArgs, {
    cwd,
    encoding: "utf8",
    shell,
    stdio: ["ignore", "pipe", "inherit"],
  })

  if (result.error) {
    throw result.error
  }

  if (result.status !== 0) {
    throw new Error(`\`${command} ${args.join(" ")}\` exited with code ${result.status}`)
  }

  return result.stdout.trim()
}

/**
 * Starts a long-running command that `stopCommand` can stop together with everything it starts. On
 * POSIX it leads its own process group. On Windows it stays in this console, because a detached
 * child would open a console window of its own.
 */
export const startCommand = (
  command: string,
  args: readonly string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv; stdio: "inherit" | "pipe" },
) => {
  const { file, args: fileArgs, shell } = resolveCommand(command, args)

  return spawn(file, fileArgs, {
    cwd: options.cwd,
    detached: !isWindows,
    env: options.env,
    shell,
    stdio: options.stdio === "pipe" ? ["ignore", "pipe", "pipe"] : "inherit",
  })
}

/** Stops a process from `startCommand` and its children: its process group, or its tree. */
export const stopCommand = (pid: number) => {
  if (isWindows) {
    spawnSync("taskkill", ["/pid", String(pid), "/t", "/f"], { stdio: "ignore" })

    return
  }

  try {
    process.kill(-pid, "SIGTERM")
  } catch {
    try {
      process.kill(pid, "SIGTERM")
    } catch {
      // It already exited.
    }
  }
}

/** Whether `command` can be found on the PATH. */
export const isOnPath = (command: string) =>
  (isWindows
    ? spawnSync("where", [command], { stdio: "ignore" })
    : spawnSync("sh", ["-c", 'command -v "$1"', "sh", command], { stdio: "ignore" })
  ).status === 0

/** Whether two paths name the same place. Git prints Windows paths with forward slashes. */
export const samePath = (a: string, b: string, platform: NodeJS.Platform = process.platform) =>
  platform === "win32"
    ? win32.resolve(a).toLowerCase() === win32.resolve(b).toLowerCase()
    : posix.resolve(a) === posix.resolve(b)
