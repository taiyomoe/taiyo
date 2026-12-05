import type { InferRequestType } from "hono/client"
import { CONTENT_RATINGS } from "@taiyomoe/db/constants"
import { DEFAULT_USER_SETTINGS, type UserSettings } from "@taiyomoe/db/user-settings"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { isDefined, pickBy } from "remeda"
import { api } from "@/lib/api"
import { unwrap } from "@/lib/envelope"
import { type Session, sessionQueryOptions } from "@/lib/session"

export type ContentRating = UserSettings["contentRating"][number]

export type LatestUpdatesLayout = UserSettings["latestUpdatesLayout"]

type SettingsPatch = InferRequestType<(typeof api.users.me.settings)["$patch"]>["json"]

/** The user's settings, with the defaults for the ones never saved and for signed-out visitors. */
export const getSettings = (session: Session | null): UserSettings => ({
  ...DEFAULT_USER_SETTINGS,
  ...pickBy(session?.user.settings ?? {}, isDefined),
})

export function useSettings() {
  const { data: session } = useQuery({ ...sessionQueryOptions, staleTime: "static" })

  return getSettings(session ?? null)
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
      await queryClient.cancelQueries({ queryKey: sessionQueryOptions.queryKey })

      const previous = queryClient.getQueryData(sessionQueryOptions.queryKey)

      queryClient.setQueryData(sessionQueryOptions.queryKey, (session) =>
        session
          ? {
              ...session,
              user: {
                ...session.user,
                settings: { ...session.user.settings, ...pickBy(patch, isDefined) },
              },
            }
          : session,
      )

      return { previous }
    },
    onError: (_error, _patch, context) => {
      queryClient.setQueryData(sessionQueryOptions.queryKey, context?.previous)
    },
  })
}
