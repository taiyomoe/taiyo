import type { Sx } from "@taiyomoe/ui/styles/sx"
import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Link } from "@tanstack/react-router"
import type { Notification } from "@/features/notifications/api/notifications"
import { commentLocation } from "@/features/comments/lib/comment-location"

type CommentTarget = Extract<Notification, { type: "COMMENT_REPLY" }>["comment"]["target"]
type LinkProps = {
  children?: ReactNode
  onClick?: () => void
  sx?: Sx
  "aria-label"?: string
  "data-primary"?: string
}

/** Opens a comment in its thread, wherever the thread lives. */
export function CommentLink({
  target,
  commentId,
  sx,
  ...props
}: LinkProps & { target: CommentTarget; commentId: string }) {
  return <Link {...props} {...stylex.props(sx)} {...commentLocation(target, commentId)} />
}
