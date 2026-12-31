import type { Auth } from "@taiyomoe/auth/server"
import type { Cache } from "@taiyomoe/cache"
import type { NotificationEvents } from "@taiyomoe/cache/notification-events"
import type { DB } from "@taiyomoe/db"
import type { GroupInvitationMail } from "@taiyomoe/emails"
import type { MangaDexClient } from "@taiyomoe/mangadex"
import type {
  ChapterUploadProducer,
  DataExportProducer,
  MangaDexSyncProducer,
  PushSender,
} from "@taiyomoe/queue"
import type { Storage } from "@taiyomoe/s3"
import type { Meilisearch } from "@taiyomoe/search"
import type { Kysely } from "kysely"

type Mailer = {
  sendGroupInvitation: (mail: GroupInvitationMail) => Promise<void>
}

/** What the API runs on. The context middleware hands each one to the handlers as `c.var[name]`. */
export type Services = {
  db: Kysely<DB>
  storage: Storage
  /** The bucket nobody can read without a signed URL: data export archives live there. */
  privateStorage: Storage
  meili: Meilisearch
  mediasIndex: string
  auth: Auth
  cache: Cache
  chapterUploadQueue: ChapterUploadProducer
  mangaDex: MangaDexClient
  mangaDexSyncQueue: MangaDexSyncProducer
  dataExportQueue: DataExportProducer
  mailer: Mailer
  notificationEvents: NotificationEvents
  pushSender: PushSender | null
  vapidPublicKey: string | null
}
