import { createAuditLogDrain } from "@taiyomoe/audit"
import { config } from "@taiyomoe/config"
import { startJobs } from "@taiyomoe/queue"
import { createRuntime, initRuntimeLogger } from "@taiyomoe/runtime"
import { PutBucketLifecycleConfigurationCommand } from "@taiyomoe/s3"
import { JOBS } from "./jobs"

const runtime = createRuntime()

// Worker events carry no request: their audit events go to Postgres through the logger.
initRuntimeLogger({ service: "worker", drain: createAuditLogDrain(runtime.db) })

await runtime.s3
  .send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: runtime.s3Bucket,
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

const closeJobs = await startJobs(JOBS, runtime)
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
