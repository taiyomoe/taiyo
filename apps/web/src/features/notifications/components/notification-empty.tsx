import * as stylex from "@stylexjs/stylex"
import {
  BubblesIllustration,
  FlagIllustration,
  MailboxIllustration,
  OpenBookIllustration,
  ParcelIllustration,
  PodiumIllustration,
  SearchIllustration,
} from "@taiyomoe/ui/components/illustrations"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@taiyomoe/ui/components/ui/empty"
import type { NotificationCategory } from "@/features/notifications/api/notifications"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  compact: {
    flex: "1",
    paddingBlock: "2.5rem",
    paddingInline: "1.5rem",
  },
  query: {
    overflowWrap: "anywhere",
  },
  compactArt: {
    width: "8rem",
  },
})
const CATEGORY_EMPTY = {
  chapters: {
    illustration: OpenBookIllustration,
    title: m.notifications_empty_chapters,
    description: m.notifications_empty_chapters_description,
  },
  replies: {
    illustration: BubblesIllustration,
    title: m.notifications_empty_replies,
    description: m.notifications_empty_replies_description,
  },
  activity: {
    illustration: MailboxIllustration,
    title: m.notifications_empty_activity,
    description: m.notifications_empty_activity_description,
  },
  rewards: {
    illustration: PodiumIllustration,
    title: m.notifications_empty_rewards,
    description: m.notifications_empty_rewards_description,
  },
  moderation: {
    illustration: FlagIllustration,
    title: m.notifications_empty_moderation,
    description: m.notifications_empty_moderation_description,
  },
  account: {
    illustration: ParcelIllustration,
    title: m.notifications_empty_account,
    description: m.notifications_empty_account_description,
  },
} as const
const emptyStateOf = ({
  category,
  unread,
  query,
}: {
  category: NotificationCategory | undefined
  unread: boolean
  query: string
}) => {
  if (query !== "") {
    return {
      illustration: SearchIllustration,
      title: () => m.notifications_empty_search({ query }),
      description: m.notifications_empty_search_description,
    }
  }

  if (unread) {
    return {
      illustration: MailboxIllustration,
      title: m.notifications_empty_unread,
      description: m.notifications_empty_unread_description,
    }
  }

  return category === undefined
    ? {
        illustration: MailboxIllustration,
        title: m.notifications_empty,
        description: m.notifications_empty_description,
      }
    : CATEGORY_EMPTY[category]
}

export function NotificationEmpty({
  category,
  unread = false,
  query = "",
  compact = false,
}: {
  category?: NotificationCategory | undefined
  unread?: boolean
  query?: string
  compact?: boolean
}) {
  const {
    illustration: Illustration,
    title,
    description,
  } = emptyStateOf({ category, unread, query })

  return (
    <Empty sx={compact && styles.compact}>
      <EmptyHeader>
        <EmptyMedia>
          <Illustration sx={compact && styles.compactArt} />
        </EmptyMedia>
        <EmptyTitle sx={styles.query}>{title()}</EmptyTitle>
        <EmptyDescription>{description()}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
