import { createContext, use } from "react"
import type { CommentImage } from "@/features/comments/api/comments"
import type { CommentLocationTarget } from "@/features/comments/lib/comment-location"
import type { Session } from "@/lib/session"

export type CommentsContextValue = {
  target: CommentLocationTarget
  viewer: Session["user"] | null
  canReview: boolean
  canRemoveImages: boolean
}

export const CommentsContext = createContext<CommentsContextValue | null>(null)

export const useCommentsContext = () => {
  const value = use(CommentsContext)

  if (value === null) {
    throw new Error("useCommentsContext must be used inside a comment section")
  }

  return value
}

export type CommentImageEditing = {
  toggleSpoiler: (id: string) => void
  remove: (id: string) => void
}

export const CommentImagesContext = createContext<{
  images: ReadonlyMap<string, CommentImage>
  interactive: boolean
  editing: CommentImageEditing | null
}>({ images: new Map(), interactive: false, editing: null })
