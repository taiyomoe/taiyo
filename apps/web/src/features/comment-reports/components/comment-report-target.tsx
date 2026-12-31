import type { CommentTargetType } from "@taiyomoe/db/constants"
import type { ComponentProps, ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import {
  type CommentLocationTarget,
  commentLocation,
} from "@/features/comments/lib/comment-location"
import { m } from "@/paraglide/messages"

export const COMMENT_TARGET_LABELS = {
  MEDIA: m.comment_reports_target_media,
  CHAPTER: m.comment_reports_target_chapter,
  GROUP: m.comment_reports_target_group,
  USER: m.comment_reports_target_user,
} satisfies Record<CommentTargetType, () => string>

/** A link to a comment where it was posted, scrolled to and highlighted. */
export function CommentTargetLink({
  target,
  commentId,
  children,
  ...props
}: Omit<ComponentProps<"a">, "href" | "target"> & {
  target: CommentLocationTarget
  commentId: string
  children?: ReactNode
}) {
  return (
    <Link {...props} {...commentLocation(target, commentId)}>
      {children}
    </Link>
  )
}
