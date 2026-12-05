import { serve } from "@hono/node-server"
import { createAuth } from "@taiyomoe/auth/server"
import { createCache } from "@taiyomoe/cache"
import {
  getChapterUploadProducer,
  getMangaDexSyncProducer,
  getVapidPublicKey,
} from "@taiyomoe/queue"
import { createRuntime, initRuntimeLogger } from "@taiyomoe/runtime"
import { createApp } from "./app"
import { sendAuthEmail } from "./emails/send-auth-email"
import { sendGroupInvitationEmail } from "./emails/send-group-invitation-email"
import { corsAllowedOrigins, env } from "./env"

// The image's smoke test imports this file with TEST set, to check that every import resolves.
if ((process.env.TEST ?? "") === "") {
  initRuntimeLogger({ service: "api" })

  const runtime = createRuntime()
  const cache = createCache()
  const app = createApp(
    {
      ...runtime,
      auth: createAuth({
        db: runtime.db,
        cache,
        trustedOrigins: corsAllowedOrigins,
        sendEmail: sendAuthEmail,
      }),
      cache,
      chapterUploadQueue: getChapterUploadProducer(),
      mangaDexSyncQueue: getMangaDexSyncProducer(),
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
