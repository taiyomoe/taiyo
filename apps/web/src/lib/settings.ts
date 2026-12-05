import type { InferRequestType } from "hono/client"
import { config } from "@taiyomoe/config"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { isDefined, pickBy } from "remeda"
import { api } from "@/lib/api"
import { unwrap } from "@/lib/envelope"
import { type Session, sessionQueryOptions, updateSession, useOptionalSession } from "@/lib/session"

type UserSettings = Session["user"]["settings"]

export type ContentRating = NonNullable<UserSettings["contentRating"]>[number]

export type LatestUpdatesLayout = NonNullable<UserSettings["latestUpdatesLayout"]>

type SettingsPatch = InferRequestType<(typeof api.users.me.settings)["$patch"]>["json"]

export const getContentRatings = (session: Session | null): readonly ContentRating[] =>
  session?.user.settings.contentRating ?? config.settings.contentRating

export function useSettings() {
  const session = useOptionalSession()

  return {
    contentRatings: getContentRatings(session),
    latestUpdatesLayout:
      session?.user.settings.latestUpdatesLayout ?? config.settings.latestUpdatesLayout,
  }
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (patch: SettingsPatch) =>
      unwrap(await api.users.me.settings.$patch({ json: patch })),
    onMutate: async (patch) => {
      const previous = queryClient.getQueryData(sessionQueryOptions.queryKey)

      await updateSession(queryClient, (session) => ({
        ...session,
        user: {
          ...session.user,
          settings: { ...session.user.settings, ...pickBy(patch, isDefined) },
        },
      }))

      return { previous }
    },
    onError: async (_error, _patch, context) => {
      const previous = context?.previous

      if (previous) {
        await updateSession(queryClient, () => previous)
      }
    },
  })
}
