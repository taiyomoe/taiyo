import { createNotificationEvents } from "@taiyomoe/cache/notification-events"
import { getDb } from "@taiyomoe/db"
import { createMangaDexClient } from "@taiyomoe/mangadex"
import { createWebPushSender } from "@taiyomoe/queue"
import { createPrivateStorage, createStorage } from "@taiyomoe/s3"
import { getMeiliClient, SEARCH_INDEXES } from "@taiyomoe/search"
import { auditRedactPreset, type DrainContext, type DrainFn, initLogger } from "evlog"
import { createHyperDXDrain } from "evlog/hyperdx"
import { createDrainPipeline } from "evlog/pipeline"
import { env } from "./env"

/** The clients both the API and the worker run on. */
export const createRuntime = () => ({
  db: getDb(),
  storage: createStorage(),
  privateStorage: createPrivateStorage(),
  meili: getMeiliClient(),
  mediasIndex: SEARCH_INDEXES.MEDIAS,
  mangaDex: createMangaDexClient(),
  notificationEvents: createNotificationEvents(),
  pushSender: createWebPushSender(),
})

/**
 * Names `service` in every log event, which evlog would call "app", and redacts secrets only, so
 * audit events keep who did what. Every event goes to HyperDX when it is configured, and to `drain`.
 */
export const initRuntimeLogger = ({ service, drain }: { service: string; drain?: DrainFn }) => {
  const hyperdxDrain =
    env.HYPERDX_ENDPOINT === undefined || env.HYPERDX_INGESTION_KEY === undefined
      ? undefined
      : createDrainPipeline<DrainContext>()(
          createHyperDXDrain({ endpoint: env.HYPERDX_ENDPOINT, apiKey: env.HYPERDX_INGESTION_KEY }),
        )

  initLogger({
    env: { service },
    // initLogger takes a single drain.
    drain: async (ctx) => {
      hyperdxDrain?.(ctx)
      await drain?.(ctx)
    },
    redact: { ...auditRedactPreset, builtins: false },
  })
}
