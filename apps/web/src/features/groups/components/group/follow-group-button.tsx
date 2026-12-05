import * as stylex from "@stylexjs/stylex"
import { Bookmark, Check } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { groupFollowQueryOptions, groupQueryOptions } from "@/features/groups/api/groups"
import { api } from "@/lib/api"
import { unwrap } from "@/lib/envelope"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  button: {
    width: "100%",
  },
  compact: {
    width: "auto",
  },
  skeleton: {
    borderRadius: radius.full,
    height: "2.75rem",
  },
  compactSkeleton: {
    height: "2.25rem",
    width: "7rem",
  },
})

export function FollowGroupButton({
  groupId,
  compact = false,
}: {
  groupId: string
  compact?: boolean
}) {
  const queryClient = useQueryClient()
  const follow = useQuery(groupFollowQueryOptions(groupId))
  const toggle = useMutation({
    mutationFn: async (next: boolean) => {
      const param = { param: { id: groupId } }

      return unwrap(
        next
          ? await api.groups[":id"].follow.$post(param)
          : await api.groups[":id"].follow.$delete(param),
      )
    },
    onSuccess: (state) => {
      queryClient.setQueryData(groupFollowQueryOptions(groupId).queryKey, state)
      queryClient.setQueryData(groupQueryOptions(groupId).queryKey, (group) =>
        group === undefined ? group : { ...group, followerCount: state.followerCount },
      )
    },
  })

  if (follow.data === undefined) {
    return <Skeleton sx={[styles.skeleton, compact && styles.compactSkeleton]} />
  }

  const following = toggle.isPending ? toggle.variables : follow.data.following

  return (
    <Button
      aria-pressed={following}
      onClick={() => {
        toggle.mutate(!following)
      }}
      size={compact ? "default" : "lg"}
      sx={[styles.button, compact && styles.compact]}
      variant={following ? "secondary" : "default"}
    >
      {following ? <Check /> : <Bookmark />}
      {following ? m.group_following() : m.group_follow()}
    </Button>
  )
}
