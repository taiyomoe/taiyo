import { noop } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { SettingsPage } from "@/features/settings/components/settings-page"
import { SETTINGS_TABS } from "@/features/settings/lib/settings-tabs"
import { userProfileQueryOptions } from "@/features/users/api/profile"
import { m } from "@/paraglide/messages"

const searchSchema = z.object({
  tab: z.enum(SETTINGS_TABS).optional().catch(undefined),
})

export const Route = createFileRoute("/_authed/settings")({
  validateSearch: searchSchema,
  loader: async ({ context }) => {
    const username = context.session.user.username

    if (typeof username !== "string" || username === "") {
      return
    }

    const profile = context.queryClient.query(userProfileQueryOptions(username)).catch(noop)

    if (import.meta.env.SSR) {
      await profile
    }
  },
  head: () => ({ meta: [{ title: m.user_settings_meta_title() }] }),
  component: SettingsPage,
  // The page shows its own placeholders while its data loads (every query it reads sits in its own
  // `Suspense`, or does not suspend), so the page is its own pending state: it fills in, in place.
  pendingComponent: SettingsPage,
})
