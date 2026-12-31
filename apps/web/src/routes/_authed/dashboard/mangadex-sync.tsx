import { createFileRoute, redirect } from "@tanstack/react-router"
import { z } from "zod"
import { MangaDexSyncPage } from "@/features/mangadex-sync/components/mangadex-sync-page"
import { loadMediaOption } from "@/features/media-images/lib/media-option"
import { getPermissions } from "@/lib/permissions"
import { m } from "@/paraglide/messages"

const searchSchema = z.object({
  mediaId: z.uuid().optional().catch(undefined),
})

export const Route = createFileRoute("/_authed/dashboard/mangadex-sync")({
  head: () => ({ meta: [{ title: m.mangadex_meta_title() }] }),
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (!getPermissions(context.session.user)("media.syncMangaDex")) {
      throw redirect({ to: "/dashboard" })
    }
  },
  loaderDeps: ({ search }) => ({ mediaId: search.mediaId }),
  loader: async ({ context, deps }) => ({
    media: await loadMediaOption(context.queryClient, deps.mediaId),
  }),
  component: MangaDexSyncPage,
})
