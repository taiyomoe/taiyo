import type { InferRequestType } from "hono/client"
import { CONTENT_RATINGS } from "@taiyomoe/db/constants"
import { DEFAULT_USER_SETTINGS, type UserSettings } from "@taiyomoe/db/user-settings"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { isDefined, pickBy } from "remeda"
import { api } from "@/lib/api"
import { unwrap } from "@/lib/envelope"
import { type Session, sessionQueryOptions, updateSession, useOptionalSession } from "@/lib/session"

export type ContentRating = UserSettings["contentRating"][number]

export type LatestUpdatesLayout = UserSettings["latestUpdatesLayout"]

type SettingsPatch = InferRequestType<(typeof api.users.me.settings)["$patch"]>["json"]

/** The user's settings, with the defaults for the ones never saved and for signed-out visitors. */
export const getSettings = (session: Session | null): UserSettings => ({
  ...DEFAULT_USER_SETTINGS,
  ...pickBy(session?.user.settings ?? {}, isDefined),
})

export function useSettings() {
  const session = useOptionalSession()

  return getSettings(session)
}

/** The content ratings with `rating` shown or hidden, kept in their canonical order. */
export const toggleContentRating = (
  ratings: readonly ContentRating[],
  rating: ContentRating,
  shown: boolean,
) =>
  CONTENT_RATINGS.filter((candidate) =>
    candidate === rating ? shown : ratings.includes(candidate),
  )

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
