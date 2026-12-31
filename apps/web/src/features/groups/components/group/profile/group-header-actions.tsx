import type { Sx } from "@taiyomoe/ui/styles/sx"
import * as stylex from "@stylexjs/stylex"
import { Settings } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Link } from "@tanstack/react-router"
import type { Group } from "@/features/groups/api/groups"
import { ClaimAction } from "@/features/groups/components/group/claim-action"
import { FollowGroupButton } from "@/features/groups/components/group/follow-group-button"
import { ReportGroupDialog } from "@/features/groups/components/group/report-group-dialog"
import { ShareGroupButton } from "@/features/groups/components/group/share-group-button"
import { usePermissions } from "@/lib/permissions"
import { useSession } from "@/lib/session"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  // The row may shrink and wrap onto a second line. On a 320px phone, claim, report, share and
  // follow next to the emblem are wider than the screen, and a row that could not shrink ran
  // past its edge.
  root: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
    flexShrink: 1,
    flexWrap: "wrap",
    justifyContent: "flex-end",
    minWidth: 0,
  },
})

export function GroupHeaderActions({ group, sx }: { group: Group; sx?: Sx }) {
  const can = usePermissions(useSession().user)
  const canManage =
    can("group.manageMembers", { id: group.id }) || can("group.update", { id: group.id })

  return (
    <div sx={[styles.root, sx]}>
      {canManage ? (
        <Button
          aria-label={m.group_manage()}
          render={<Link params={{ groupId: group.id }} to="/dashboard/groups/$groupId" />}
          size="icon"
          title={m.group_manage()}
          variant="outline"
        >
          <Settings />
        </Button>
      ) : null}
      {group.owned ? null : <ClaimAction group={group} />}
      <ReportGroupDialog group={group} iconOnly />
      <ShareGroupButton group={group} size="icon" />
      <FollowGroupButton compact groupId={group.id} />
    </div>
  )
}
