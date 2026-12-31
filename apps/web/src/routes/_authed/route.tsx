import { Outlet, createFileRoute, redirect } from "@tanstack/react-router"
import { authLink } from "@/features/auth/lib/auth-link"
import { useOptionalSession } from "@/lib/session"

// Every page but the landing, auth and legal pages needs an account.
export const Route = createFileRoute("/_authed")({
  beforeLoad: ({ context: { session }, location }) => {
    if (session === null) {
      throw redirect(authLink("/auth/sign-in", location.href))
    }

    return { session }
  },
  component: AuthedLayout,
})

function AuthedLayout() {
  // Null while signing out, until the router leaves the page.
  return useOptionalSession() === null ? null : <Outlet />
}
