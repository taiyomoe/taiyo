import type { Sx } from "@taiyomoe/ui/styles/sx"
import { Clock } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { LabelStack } from "@taiyomoe/ui/components/ui/label-stack"
import { useQuery } from "@tanstack/react-query"
import type { Group } from "@/features/groups/api/groups"
import { myOwnershipRequestsQueryOptions } from "@/features/groups/api/groups"
import { ClaimGroupDialog } from "@/features/groups/components/group/claim-group-dialog"
import { m } from "@/paraglide/messages"

/**
 * Both labels share the button's width, so it keeps its size, and the buttons beside it stay
 * put, when the viewer's requests load and show a claim already under review.
 */
const claimLabels = (current: "claim" | "pending") => (
  <LabelStack
    current={current}
    labels={{
      claim: m.group_claim(),
      pending: (
        <>
          <Clock />
          {m.group_claim_pending()}
        </>
      ),
    }}
  />
)

export function ClaimAction({ group, sx }: { group: Group; sx?: Sx }) {
  const requests = useQuery(myOwnershipRequestsQueryOptions)
  const pending = requests.data?.some(
    (request) => request.groupId === group.id && request.status === "PENDING",
  )

  if (pending === true) {
    return (
      <Button disabled sx={sx} variant="secondary">
        {claimLabels("pending")}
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
          {claimLabels("claim")}
        </Button>
      }
    />
  )
}
