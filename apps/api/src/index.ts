import { serve } from "@hono/node-server"
import { createAuth } from "@taiyomoe/auth/server"
import { createCache } from "@taiyomoe/cache"
import { sendAuthEmail, sendGroupInvitationEmail } from "@taiyomoe/emails"
import {
  chapterUploadJob,
  dataExportProducer,
  getVapidPublicKey,
  mangaDexSyncJob,
} from "@taiyomoe/queue"
import { createRuntime, initRuntimeLogger } from "@taiyomoe/runtime"
import { log } from "evlog"
import { createApp } from "./app"
import { corsAllowedOrigins, env } from "./env"
import { createAccountDeletion } from "./utils/account-deletion"

// The image's smoke test imports this file with TEST set, to check that every import resolves.
if ((process.env.TEST ?? "") === "") {
  initRuntimeLogger({ service: "api" })

  const runtime = createRuntime()
  const cache = createCache()
  const webOrigin = corsAllowedOrigins[0]
  const app = createApp(
    {
      ...runtime,
      auth: createAuth({
        db: runtime.db,
        cache,
        trustedOrigins: corsAllowedOrigins,
        sendEmail: sendAuthEmail,
        // The deletion link opens the web app: without its origin, accounts cannot be deleted.
        ...(webOrigin === undefined
          ? {}
          : {
              accountDeletion: createAccountDeletion({
                ...runtime,
                webOrigin,
                onError: (err) => {
                  log.error("account-deletion", String(err))
                },
              }),
            }),
      }),
      cache,
      chapterUploadQueue: chapterUploadJob,
      mangaDexSyncQueue: mangaDexSyncJob,
      dataExportQueue: dataExportProducer,
      mailer: { sendGroupInvitation: sendGroupInvitationEmail },
      vapidPublicKey: getVapidPublicKey(),
    },
    { exposeErrors: process.env.NODE_ENV !== "production" },
  )
  const server = serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
    // oxlint-disable-next-line no-console
    console.debug(`Server is running on http://localhost:${port}`)
  })
  // Stop accepting connections, let in-flight requests finish, then release the pool.
  const handleShutdownSignal = () => {
    server.close(() => {
      runtime.db.destroy().then(
        () => process.exit(0),
        () => process.exit(1),
      )
    })
  }

  process.on("SIGTERM", handleShutdownSignal)
  process.on("SIGINT", handleShutdownSignal)
}
