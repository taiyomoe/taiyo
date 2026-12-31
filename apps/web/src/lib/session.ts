import { authClient } from "@taiyomoe/auth/client"
import { type QueryClient, queryOptions, useQuery } from "@tanstack/react-query"
import { createIsomorphicFn } from "@tanstack/react-start"
import { getRequestHeader } from "@tanstack/react-start/server"
import { createContext, use } from "react"

export type Session = typeof authClient.$Infer.Session

const getSession = createIsomorphicFn()
  .server(() =>
    authClient.getSession({
      fetchOptions: { headers: { cookie: getRequestHeader("cookie") ?? "" } },
    }),
  )
  .client(() => authClient.getSession())

export const sessionQueryOptions = queryOptions({
  queryKey: ["session"],
  queryFn: async () => (await getSession()).data ?? null,
  staleTime: "static",
})

/** The visitor's session, or null when signed out. The root route loads it before any page. */
export const useOptionalSession = () => useQuery(sessionQueryOptions).data ?? null

/** Set by the root route. */
export const SessionContext = createContext<Session | null>(null)

/** The session, on a page only a signed-in visitor sees. */
export const useSession = () => {
  const session = use(SessionContext)

  if (session === null) {
    throw new Error("useSession is only for the pages behind sign-in")
  }

  return session
}

/**
 * Changes the session of the account that stays signed in: `patch` edits it in place, `"reload"`
 * fetches it again. Every page and loader reads the session from this cache, so nothing else
 * has to be refreshed.
 */
export const updateSession = async (
  queryClient: QueryClient,
  change: ((session: Session) => Session) | "reload",
) => {
  await queryClient.cancelQueries({ queryKey: sessionQueryOptions.queryKey })

  if (change === "reload") {
    await queryClient.refetchQueries({ queryKey: sessionQueryOptions.queryKey })

    return
  }

  queryClient.setQueryData(sessionQueryOptions.queryKey, (session) =>
    session ? change(session) : session,
  )
}
