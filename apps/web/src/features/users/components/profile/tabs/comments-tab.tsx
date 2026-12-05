import { getRouteApi } from "@tanstack/react-router"
import type { UserProfile } from "@/features/users/api/profile"
import { CommentSection } from "@/features/comments/components/comment-section"

const routeApi = getRouteApi("/_authed/users/$username")

export function CommentsTab({ profile }: { profile: UserProfile }) {
  const { comment } = routeApi.useSearch()

  return (
    <CommentSection
      linkedCommentId={comment ?? null}
      target={{ type: "USER", id: profile.id, username: profile.username }}
    />
  )
}
