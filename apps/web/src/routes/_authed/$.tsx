import { createFileRoute, notFound } from "@tanstack/react-router"

// Unknown addresses land here rather than on the root, so they need an account too.
export const Route = createFileRoute("/_authed/$")({
  loader: () => {
    throw notFound()
  },
})
