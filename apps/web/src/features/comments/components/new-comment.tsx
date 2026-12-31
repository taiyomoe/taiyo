import * as stylex from "@stylexjs/stylex"
import type { CommentTarget } from "@/features/comments/lib/comment-target"
import type { Session } from "@/lib/session"
import { useCreateComment } from "@/features/comments/api/comments"
import { CommentComposer } from "@/features/comments/components/comment-composer"
import { commentStyles } from "@/features/comments/components/comment-styles"
import { PersonAvatar } from "@/features/groups/components/group-avatar"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  root: {
    gap: "0.875rem",
    alignItems: "flex-start",
    display: "flex",
  },
  composer: {
    flexGrow: 1,
    minWidth: 0,
  },
})

export function NewComment({ target, viewer }: { target: CommentTarget; viewer: Session["user"] }) {
  const create = useCreateComment(target)

  return (
    <div sx={styles.root}>
      <PersonAvatar
        person={{
          id: viewer.id,
          displayUsername: viewer.displayUsername ?? viewer.name,
          image: viewer.image ?? null,
        }}
        sx={commentStyles.avatar}
      />
      <div sx={styles.composer}>
        <CommentComposer
          error={create.isError ? getErrorMessage(create.error) : null}
          onSubmit={(content) => create.mutateAsync(content)}
          pending={create.isPending}
          placeholder={m.comments_placeholder()}
          submitLabel={m.comments_post()}
        />
      </div>
    </div>
  )
}
