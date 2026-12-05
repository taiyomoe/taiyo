import { canLoseOwner, type MemberTarget, type Permissions } from "@taiyomoe/permissions"
import type { GroupMember } from "@/features/groups/api/groups"

/** What the viewer may do to one member of the group they manage. */
export const getMemberAccess = (
  member: GroupMember,
  {
    can,
    groupId,
    userId,
    owners,
  }: { can: Permissions; groupId: string; userId: string; owners: number },
) => {
  const target: MemberTarget = {
    groupId,
    userId: member.userId,
    role: member.role,
    permissions: member.permissions ?? [],
  }
  const self = member.userId === userId
  const losable = canLoseOwner(can, member, owners)

  return {
    target,
    self,
    edit:
      member.permissions !== null &&
      can("group.updateMember", { member: target, permissions: target.permissions }),
    remove: !self && losable && can("group.removeMember", target),
    promote: can("group.promoteMember", target),
    transfer: !self && member.role !== "OWNER" && can("group.transferOwnership", { id: groupId }),
    stepDown: self && losable && can("group.demoteMember", target),
    leave: self && losable,
  }
}

export type MemberAccess = ReturnType<typeof getMemberAccess>
