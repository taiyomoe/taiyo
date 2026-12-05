import { RedisStore, type RedisClient } from "@hono-rate-limiter/redis"
import { rawCacheClient } from "@taiyomoe/cache"
import { rateLimiter } from "hono-rate-limiter"

// hono-rate-limiter/redis expects an Upstash-style client; ioredis exposes
// the same primitives under different method names. Wrap once at module load.
const adapter: RedisClient = {
  scriptLoad: (script) =>
    rawCacheClient.script("LOAD", script).then((value) => {
      if (typeof value !== "string") {
        throw new TypeError(`Expected a string reply, got ${typeof value}`)
      }

      return value
    }),
  evalsha: <TData>(sha1: string, keys: string[], args: unknown[]) =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    rawCacheClient.evalsha(sha1, keys.length, ...keys, ...args.map(String)) as Promise<TData>,
  decr: (key) => rawCacheClient.decr(key),
  del: (key) => rawCacheClient.del(key),
}

// Keys on `actor`, so a route that knows its caller mounts this after withAuth or withOptionalAuth.
export const rateLimit = ({
  prefix,
  windowMs,
  limit,
}: {
  prefix: string
  windowMs: number
  limit: number
}) =>
  rateLimiter({
    store: new RedisStore({ client: adapter, prefix: `rl:${prefix}:` }),
    windowMs,
    limit: (c) => (c.var.actor?.role === "ADMIN" ? Number.POSITIVE_INFINITY : limit),
    standardHeaders: "draft-7",
    // Cloudflare sets cf-connecting-ip; the client writes X-Forwarded-For. A request without it
    // skipped Cloudflare, so nothing about its origin is trustworthy: all of them share one budget.
    keyGenerator: (c) => c.var.actor?.id ?? c.req.header("cf-connecting-ip") ?? "anon",
    // oxlint-disable-next-line typescript/strict-void-return
    handler: (c) => c.fail("RATE_LIMITED"),
  })
