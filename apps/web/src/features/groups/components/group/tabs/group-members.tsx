import * as stylex from "@stylexjs/stylex"
import { BadgeIllustration } from "@taiyomoe/ui/components/illustrations"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Suspense } from "react"
import { range } from "remeda"
import { formatNumber } from "@/features/dashboard/lib/format"
import { groupMembersQueryOptions } from "@/features/groups/api/groups"
import {
  GroupPeopleRow,
  GroupPeopleRowSkeleton,
} from "@/features/groups/components/group/profile/group-people-row"
import { groupProfileStyles } from "@/features/groups/components/group/profile/group-profile-styles"
import { GroupTabEmpty } from "@/features/groups/components/group/tabs/group-tab-empty"
import { RoleBadge } from "@/features/groups/components/role-badge"
import { formatMonthYear } from "@/features/groups/lib/group-format"
import { m } from "@/paraglide/messages"

/** Past this many, the rows a skeleton shows already fill the screen. */
const MAX_SKELETON_ROWS = 12
const styles = stylex.create({
  grid: {
    margin: 0,
    padding: 0,
    listStyle: "none",
    columnGap: "1.5rem",
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 1fr)",
      [breakpoints.md]: {
        default: "repeat(2, minmax(0, 1fr))",
        [breakpoints.xl]: "repeat(3, minmax(0, 1fr))",
      },
    },
    rowGap: "0.25rem",
  },
  headingLine: {
    width: "6rem",
  },
})

export function GroupMembers({ groupId, memberCount }: { groupId: string; memberCount: number }) {
  return (
    <Suspense fallback={<MembersSkeleton count={memberCount} />}>
      <MemberSections groupId={groupId} />
    </Suspense>
  )
}

/**
 * A section heading and one row per member the group counts, at the size of the real ones: six
 * flat blocks, with no heading, grew into a titled list of another length once it loaded.
 */
function MembersSkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden sx={groupProfileStyles.column}>
      <section sx={[groupProfileStyles.section, groupProfileStyles.flush]}>
        <Skeleton sx={[groupProfileStyles.sectionTitle, styles.headingLine]} text />
        <ul sx={styles.grid}>
          {range(0, Math.min(Math.max(count, 1), MAX_SKELETON_ROWS)).map((index) => (
            <li key={index}>
              <GroupPeopleRowSkeleton />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function MemberSections({ groupId }: { groupId: string }) {
  const { data: members } = useSuspenseQuery(groupMembersQueryOptions(groupId))
  const sections = [
    { title: m.group_members_leadership(), members: members.filter((x) => x.role === "OWNER") },
    { title: m.group_members_team(), members: members.filter((x) => x.role === "MEMBER") },
  ].filter((section) => section.members.length > 0)

  if (sections.length === 0) {
    return <GroupTabEmpty illustration={BadgeIllustration}>{m.group_members_empty()}</GroupTabEmpty>
  }

  return (
    <div sx={groupProfileStyles.column}>
      {sections.map((section, index) => (
        <section
          key={section.title}
          sx={[groupProfileStyles.section, index === 0 && groupProfileStyles.flush]}
        >
          <h2 sx={groupProfileStyles.sectionTitle}>
            {section.title}
            <span sx={groupProfileStyles.count}>{formatNumber(section.members.length)}</span>
          </h2>
          <ul sx={styles.grid}>
            {section.members.map((member) => (
              <li key={member.userId}>
                <GroupPeopleRow
                  member={member}
                  meta={m.group_member_meta({
                    date: formatMonthYear(member.createdAt),
                    count: formatNumber(member.chapterCount),
                  })}
                  trailing={member.role === "OWNER" ? <RoleBadge role="OWNER" /> : null}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
