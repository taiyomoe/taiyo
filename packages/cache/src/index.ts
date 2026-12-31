import DF from "ioredis"
import SuperJSON from "superjson"
import { env } from "./env"
import { parseCache } from "./utils/parse-cache"

const HOUR = 60 * 60
const INCREMENT_WITH_TTL = `
local value = redis.call('INCR', KEYS[1])
if value == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return value
`

export type Cache = ReturnType<typeof createCache>

/**
 * A Dragonfly client that connects on its first command. Every key starts with `namespace`, so
 * test apps sharing one server never read each other's entries.
 */
export const createCache = ({
  url = env.DRAGONFLY_URL,
  namespace = "",
}: { url?: string; namespace?: string } = {}) => {
  const redis = new DF(url, { lazyConnect: true })
  const inFlight = new Map<string, Promise<unknown>>()
  const authKey = (id: string) => `${namespace}users:auth:${id}`
  const verificationKey = (id: string) => `${namespace}users:verification-email-sent-at:${id}`

  return {
    redis,
    namespace,
    /** Better Auth's secondary storage. */
    auth: {
      set: (id: string, value: string, ttl = 60) => redis.setex(authKey(id), ttl, value),
      get: (id: string) => redis.get(authKey(id)),
      invalidate: (id: string) => redis.del(authKey(id)).then(() => null),
      getAndDelete: (id: string) => redis.getdel(authKey(id)),
      increment: (id: string, ttl: number) =>
        redis.eval(INCREMENT_WITH_TTL, 1, authKey(id), ttl).then((value) => {
          if (typeof value !== "number") {
            throw new TypeError(`Expected a number reply, got ${typeof value}`)
          }

          return value
        }),
    },
    verificationEmailSentAt: {
      set: (id: string, value: Date) =>
        redis.setex(verificationKey(id), HOUR, SuperJSON.stringify(value)),
      get: (id: string) => parseCache<Date>(redis.get(verificationKey(id))),
    },
    /**
     * The value cached under `key`, or the result of `load`, cached for `ttl` seconds unless
     * `cacheIf` rejects it. Concurrent misses share one load instead of each running it.
     */
    cached: async <T>(
      key: string,
      ttl: number,
      load: () => Promise<T>,
      { cacheIf }: { cacheIf?: (value: T) => boolean } = {},
    ): Promise<T> => {
      const fullKey = `${namespace}${key}`
      const hit = await parseCache<T>(redis.get(fullKey))

      if (hit !== null) {
        return hit
      }

      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const loading = inFlight.get(fullKey) as Promise<T> | undefined

      if (loading !== undefined) {
        return loading
      }

      const pending = load()
        .then(async (value) => {
          if (cacheIf?.(value) ?? true) {
            await redis.setex(fullKey, ttl, SuperJSON.stringify(value))
          }

          return value
        })
        .finally(() => {
          inFlight.delete(fullKey)
        })

      inFlight.set(fullKey, pending)

      return pending
    },
  }
}
