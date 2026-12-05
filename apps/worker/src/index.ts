import { createAuditLogDrain } from "@taiyomoe/audit"
import { createNotificationEvents } from "@taiyomoe/cache/notification-events"
import { config } from "@taiyomoe/config"
import { getDb } from "@taiyomoe/db"
import { createMangaDexClient } from "@taiyomoe/mangadex"
import { createWebPushSender, startJobs } from "@taiyomoe/queue"
import { getS3Bucket, getS3Client, PutBucketLifecycleConfigurationCommand } from "@taiyomoe/s3"
import { getMeiliClient, SEARCH_INDEXES } from "@taiyomoe/search"
import { auditRedactPreset, type DrainContext, initLogger } from "evlog"
import { createHyperDXDrain } from "evlog/hyperdx"
import { createDrainPipeline } from "evlog/pipeline"
import { env } from "./env"
import { JOBS, type WorkerDeps } from "./jobs"

const db = getDb()
const deps: WorkerDeps = {
  db,
  s3: getS3Client(),
  s3Bucket: getS3Bucket(),
  mangaDex: createMangaDexClient(),
  meili: getMeiliClient(),
  mediasIndex: SEARCH_INDEXES.MEDIAS,
  send: createWebPushSender(),
  notificationEvents: createNotificationEvents(),
}
const auditLogDrain = createAuditLogDrain(db)
const hyperdxDrain =
  (process.env.TEST ?? "") !== "" ||
  env.HYPERDX_ENDPOINT === undefined ||
  env.HYPERDX_INGESTION_KEY === undefined
    ? null
    : createDrainPipeline<DrainContext>()(
        createHyperDXDrain({ endpoint: env.HYPERDX_ENDPOINT, apiKey: env.HYPERDX_INGESTION_KEY }),
      )

// initLogger takes a single drain: audit events go to Postgres, every event to HyperDX.
initLogger({
  env: { service: "worker" },
  drain: async (ctx) => {
    hyperdxDrain?.(ctx)
    await auditLogDrain(ctx)
  },
  redact: { ...auditRedactPreset, builtins: false },
})

await deps.s3
  .send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: deps.s3Bucket,
      LifecycleConfiguration: {
        Rules: [
          {
            ID: "expire-staging",
            Status: "Enabled",
            Filter: { Prefix: "staging/" },
            Expiration: { Days: config.images.stagingExpiryDays },
          },
        ],
      },
    }),
  )
  .catch((err: unknown) => {
    // oxlint-disable-next-line no-console
    console.warn("staging lifecycle rule not applied (store may not support it):", err)
  })

const closeJobs = await startJobs(JOBS, deps)
const handleShutdownSignal = () => {
  closeJobs()
    .then(() => {
      process.exit(0)
    })
    .catch((err: unknown) => {
      // oxlint-disable-next-line no-console
      console.error("worker shutdown failed:", err)
      process.exit(1)
    })
}

process.on("SIGTERM", handleShutdownSignal)
process.on("SIGINT", handleShutdownSignal)
