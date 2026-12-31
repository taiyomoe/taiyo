import type { CommentTargetType } from "@taiyomoe/db/constants"
import { linkOptions } from "@tanstack/react-router"

/** Profile URLs use the username, so a USER target needs one to be linked. */
export type CommentLocationTarget = {
  [Type in CommentTargetType]: Type extends "USER"
    ? { type: Type; id: string; username: string | null }
    : { type: Type; id: string }
}[CommentTargetType]

/**
 * Where a comment is shown in its thread, scrolled to and highlighted. The last
 * branch reads `username`, so a new target type fails to compile until handled.
 */
export const commentLocation = (target: CommentLocationTarget, commentId: string) => {
  if (target.type === "MEDIA") {
    return linkOptions({
      to: "/media/$mediaId",
      params: { mediaId: target.id },
      search: { tab: "comments", comment: commentId },
    })
  }

  if (target.type === "CHAPTER") {
    return linkOptions({
      to: "/chapters/$chapterId",
      params: { chapterId: target.id },
      search: { comment: commentId },
    })
  }

  if (target.type === "GROUP") {
    return linkOptions({
      to: "/groups/$groupId",
      params: { groupId: target.id },
      search: { tab: "comments", comment: commentId },
    })
  }

  return linkOptions({
    to: "/users/$username",
    params: { username: target.username ?? "" },
    search: { tab: "comments", comment: commentId },
  })
}
