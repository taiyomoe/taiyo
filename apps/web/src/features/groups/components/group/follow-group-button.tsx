import * as stylex from "@stylexjs/stylex"
import { Bookmark, Check } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { LabelStack } from "@taiyomoe/ui/components/ui/label-stack"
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
  const loading = follow.data === undefined
  const following = toggle.isPending ? toggle.variables : follow.data?.following === true

  // While the follow state loads, the button itself waits, with both labels in it: a skeleton of
  // a guessed width made the buttons beside it move once the real one replaced it.
  return (
    <Button
      aria-pressed={loading ? undefined : following}
      loading={loading}
      onClick={() => {
        toggle.mutate(!following)
      }}
      size={compact ? "default" : "lg"}
      sx={[styles.button, compact && styles.compact]}
      variant={following || loading ? "secondary" : "default"}
    >
      {following ? <Check /> : <Bookmark />}
      <LabelStack
        current={following ? "following" : "follow"}
        labels={{ follow: m.group_follow(), following: m.group_following() }}
      />
    </Button>
  )
}
