import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import type { GroupMember } from "@/features/groups/api/groups"
import { UserLink } from "@/components/user-name/user-link"
import { PersonAvatar } from "@/features/groups/components/group-avatar"

const styles = stylex.create({
  row: {
    gap: "0.875rem",
    paddingBlock: "0.625rem",
    alignItems: "center",
    display: "flex",
    minWidth: 0,
  },
  avatar: {
    fontSize: "1rem",
    height: "2.5rem",
    width: "2.5rem",
  },
  avatarSkeleton: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: "2.5rem",
    width: "2.5rem",
  },
  nameBar: {
    width: "7rem",
  },
  metaBar: {
    width: "10rem",
  },
  // A zero basis gives the name only the room the trailing badge leaves, so a long username
  // truncates instead of squeezing the badge.
  text: {
    gap: "0.0625rem",
    display: "flex",
    flexBasis: "0%",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  name: {
    overflow: "hidden",
    fontWeight: 500,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  meta: {
    overflow: "hidden",
    color: colors.mutedForeground,
    fontSize: "0.8125rem",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
})

export function GroupPeopleRow({
  member,
  meta,
  trailing,
}: {
  member: GroupMember
  meta: string
  trailing?: ReactNode
}) {
  return (
    <div sx={styles.row}>
      <PersonAvatar
        person={{
          id: member.userId,
          displayUsername: member.displayUsername,
          image: member.image,
          avatarBorder: member.avatarBorder,
        }}
        sx={styles.avatar}
      />
      <span sx={styles.text}>
        <span sx={styles.name} title={member.displayUsername}>
          <UserLink user={member} />
        </span>
        <span sx={styles.meta} title={meta}>
          {meta}
        </span>
      </span>
      {trailing}
    </div>
  )
}

/**
 * The row while members load, built from the row's own box and lines, each one line-height tall
 * in the name's and the meta's type. A flat 3.75rem block was
 * shorter than a row (its two lines stand taller than the avatar), so every row grew on load.
 */
export function GroupPeopleRowSkeleton() {
  return (
    <div aria-hidden sx={styles.row}>
      <Skeleton sx={styles.avatarSkeleton} />
      <span sx={styles.text}>
        <Skeleton sx={[styles.name, styles.nameBar]} text />
        <Skeleton sx={[styles.meta, styles.metaBar]} text />
      </span>
    </div>
  )
}
