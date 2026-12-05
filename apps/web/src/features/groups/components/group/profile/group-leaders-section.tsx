import * as stylex from "@stylexjs/stylex"
import { useQuery } from "@tanstack/react-query"
import type { Group } from "@/features/groups/api/groups"
import { formatNumber } from "@/features/dashboard/lib/format"
import { groupMembersQueryOptions } from "@/features/groups/api/groups"
import {
  GroupPeopleRow,
  GroupPeopleRowSkeleton,
} from "@/features/groups/components/group/profile/group-people-row"
import { groupProfileStyles } from "@/features/groups/components/group/profile/group-profile-styles"
import { RoleBadge } from "@/features/groups/components/role-badge"
import { formatMonthYear } from "@/features/groups/lib/group-format"
import { isSingular } from "@/lib/plural"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  list: {
    margin: 0,
    padding: 0,
    listStyle: "none",
    display: "flex",
    flexDirection: "column",
  },
})

export function GroupLeadersSection({ group }: { group: Pick<Group, "id" | "owned"> }) {
  const members = useQuery(groupMembersQueryOptions(group.id))

  // A claimed group has an owner before its members load, so its section holds a row's place
  // meanwhile. It used to appear only then, and on a phone it pushed About, links and details
  // down under the reader.
  if (members.isPending) {
    return group.owned ? (
      <section aria-hidden sx={groupProfileStyles.section}>
        <h2 sx={groupProfileStyles.sectionTitle}>{m.group_leader()}</h2>
        <GroupPeopleRowSkeleton />
      </section>
    ) : null
  }

  const leaders = (members.data ?? []).filter((member) => member.role === "OWNER")

  if (leaders.length === 0) {
    return null
  }

  return (
    <section sx={groupProfileStyles.section}>
      <h2 sx={groupProfileStyles.sectionTitle}>
        {isSingular(leaders.length) ? m.group_leader() : m.group_leaders()}
      </h2>
      <ul sx={styles.list}>
        {leaders.map((leader) => (
          <li key={leader.userId}>
            <GroupPeopleRow
              member={leader}
              meta={m.group_leader_meta({
                date: formatMonthYear(leader.createdAt),
                count: formatNumber(leader.chapterCount),
              })}
              trailing={<RoleBadge role="OWNER" />}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
