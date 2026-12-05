import type { Sx } from "@taiyomoe/ui/styles/sx"
import { Clock } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { useQuery } from "@tanstack/react-query"
import type { Group } from "@/features/groups/api/groups"
import { myOwnershipRequestsQueryOptions } from "@/features/groups/api/groups"
import { ClaimGroupDialog } from "@/features/groups/components/group/claim-group-dialog"
import { m } from "@/paraglide/messages"

export function ClaimAction({ group, sx }: { group: Group; sx?: Sx }) {
  const requests = useQuery(myOwnershipRequestsQueryOptions)
  const pending = requests.data?.some(
    (request) => request.groupId === group.id && request.status === "PENDING",
  )

  if (pending === true) {
    return (
      <Button disabled sx={sx} variant="secondary">
        <Clock />
        {m.group_claim_pending()}
      </Button>
    )
  }

  return (
    <ClaimGroupDialog
      group={group}
      onClaimed={() => {
        void requests.refetch()
      }}
      trigger={
        <Button disabled={requests.isPending} sx={sx} variant="outline">
          {m.group_claim()}
        </Button>
      }
    />
  )
}
