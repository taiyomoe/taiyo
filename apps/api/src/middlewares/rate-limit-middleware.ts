import type { Cache } from "@taiyomoe/cache"
import type { MiddlewareHandler } from "hono"
import { RedisStore, type RedisClient } from "@hono-rate-limiter/redis"
import { rateLimiter } from "hono-rate-limiter"

type RateLimitOptions = {
  prefix: string
  windowMs: number
  limit: number
}

// hono-rate-limiter/redis expects an Upstash-style client; ioredis exposes
// the same primitives under different method names.
const toRedisClient = (redis: Cache["redis"]): RedisClient => ({
  scriptLoad: (script) =>
    redis.script("LOAD", script).then((value) => {
      if (typeof value !== "string") {
        throw new TypeError(`Expected a string reply, got ${typeof value}`)
      }

      return value
    }),
  evalsha: <TData>(sha1: string, keys: string[], args: unknown[]) =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    redis.evalsha(sha1, keys.length, ...keys, ...args.map(String)) as Promise<TData>,
  decr: (key) => redis.decr(key),
  del: (key) => redis.del(key),
})
const createLimiter = (cache: Cache, { prefix, windowMs, limit }: RateLimitOptions) =>
  rateLimiter({
    store: new RedisStore({
      client: toRedisClient(cache.redis),
      prefix: `${cache.namespace}rl:${prefix}:`,
    }),
    windowMs,
    limit: (c) => (c.var.actor?.role === "ADMIN" ? Number.POSITIVE_INFINITY : limit),
    standardHeaders: "draft-7",
    // Cloudflare sets cf-connecting-ip; the client writes X-Forwarded-For. A request without it
    // skipped Cloudflare, so nothing about its origin is trustworthy: all of them share one budget.
    keyGenerator: (c) => c.var.actor?.id ?? c.req.header("cf-connecting-ip") ?? "anon",
    // oxlint-disable-next-line typescript/strict-void-return
    handler: (c) => c.fail("RATE_LIMITED"),
  })

// Keys on `actor`, so a route that knows its caller mounts this after withAuth or withOptionalAuth.
export const rateLimit = (options: RateLimitOptions): MiddlewareHandler => {
  // Routers are shared by every app, and each app brings its own cache.
  const limiters = new WeakMap<Cache, MiddlewareHandler>()

  return (c, next) => {
    const { cache } = c.var
    let limiter = limiters.get(cache)

    if (limiter === undefined) {
      limiter = createLimiter(cache, options)
      limiters.set(cache, limiter)
    }

    return limiter(c, next)
  }
}
