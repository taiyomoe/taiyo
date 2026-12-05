import * as stylex from "@stylexjs/stylex"
import { Button } from "@taiyomoe/ui/components/ui/button"
import {
  Dialog,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@taiyomoe/ui/components/ui/dialog"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useInfiniteQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { range } from "remeda"
import { UserName } from "@/components/user-name/user-name"
import { PersonAvatar } from "@/features/groups/components/group-avatar"
import { followListQueryOptions } from "@/features/users/api/profile"
import { useHeldValue } from "@/hooks/use-held-value"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  list: {
    margin: 0,
    padding: 0,
    gap: "0.25rem",
    listStyle: "none",
    display: "flex",
    flexDirection: "column",
  },
  row: {
    padding: "0.5rem",
    borderRadius: radius.lg,
    gap: "0.75rem",
    textDecoration: "none",
    alignItems: "center",
    backgroundColor: { default: "transparent", ":hover": colors.chipHover },
    color: "inherit",
    display: "flex",
    transitionDuration: motion.hover,
    transitionProperty: "background-color",
    minWidth: 0,
  },
  names: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  name: {
    overflow: "hidden",
    fontWeight: 600,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  username: {
    overflow: "hidden",
    color: colors.mutedForeground,
    fontSize: "0.8125rem",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  // A placeholder row stacks the same two lines as a real one, in the name's and the handle's
  // own type, so the list doesn't grow when the people arrive.
  skeletonName: {
    width: "8rem",
  },
  skeletonHandle: {
    width: "5rem",
  },
  avatarSkeleton: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: "2.25rem",
    width: "2.25rem",
  },
  footer: {
    display: "flex",
    justifyContent: "center",
    paddingTop: "0.5rem",
  },
  empty: {
    margin: 0,
    paddingBlock: "1.5rem",
    color: colors.mutedForeground,
    textAlign: "center",
  },
})

export function FollowListDialog({
  userId,
  direction,
  counts,
  hiddenFor,
  onClose,
}: {
  userId: string
  direction: "followers" | "following" | null
  /** The counts on the profile, when the caller has them, to size the placeholder list. */
  counts?: { followers: number; following: number }
  hiddenFor: string | null
  onClose: () => void
}) {
  // The list that was open stays rendered while the dialog animates out: clearing it at once
  // would collapse the popup and flip its title to "Followers" in the middle of the exit.
  const [shown] = useHeldValue(direction)

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      open={direction !== null}
    >
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>
            {shown === "following" ? m.profile_following_title() : m.profile_followers_title()}
          </DialogTitle>
        </DialogHeader>
        <DialogPanel>
          {shown === null ? null : (
            <FollowList
              count={counts?.[shown] ?? 6}
              direction={shown}
              hiddenFor={shown === "following" ? hiddenFor : null}
              onNavigate={onClose}
              userId={userId}
            />
          )}
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  )
}

function FollowList({
  userId,
  direction,
  count,
  hiddenFor,
  onNavigate,
}: {
  userId: string
  direction: "followers" | "following"
  /** How many people the list holds, so the placeholder shows as many rows as are coming (up to six). */
  count: number
  hiddenFor: string | null
  onNavigate: () => void
}) {
  const query = useInfiniteQuery({
    ...followListQueryOptions(userId, direction),
    enabled: hiddenFor === null,
  })
  const users = query.data?.pages.flatMap((page) => page.data) ?? []

  if (hiddenFor !== null) {
    return <p sx={styles.empty}>{m.profile_following_hidden({ name: hiddenFor })}</p>
  }

  if (query.isPending) {
    return (
      <ul aria-hidden sx={styles.list}>
        {range(0, Math.min(6, Math.max(1, count))).map((index) => (
          <li key={index} sx={styles.row}>
            <Skeleton sx={styles.avatarSkeleton} />
            <span sx={styles.names}>
              <Skeleton sx={[styles.name, styles.skeletonName]} text />
              <Skeleton sx={[styles.username, styles.skeletonHandle]} text />
            </span>
          </li>
        ))}
      </ul>
    )
  }

  if (users.length === 0) {
    return <p sx={styles.empty}>{m.profile_follow_list_empty()}</p>
  }

  return (
    <>
      <ul sx={styles.list}>
        {users.map((user) => (
          <li key={user.id}>
            <Link
              onClick={onNavigate}
              params={{ username: user.username }}
              to="/users/$username"
              {...stylex.props(styles.row)}
            >
              <PersonAvatar person={user} />
              <span sx={styles.names}>
                <UserName effect={user.nameEffect} name={user.displayUsername} sx={styles.name} />
                <span sx={styles.username} title={`@${user.username}`}>
                  @{user.username}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {query.hasNextPage ? (
        <div sx={styles.footer}>
          <Button
            loading={query.isFetchingNextPage}
            onClick={() => {
              void query.fetchNextPage()
            }}
            size="sm"
            variant="ghost"
          >
            {m.profile_load_more()}
          </Button>
        </div>
      ) : null}
    </>
  )
}
