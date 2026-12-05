import { BookOpenText, Comment, ThumbsUp, UserAdd } from "@taiyomoe/ui/components/icons"
import { m } from "@/paraglide/messages"

/** The kinds of notification a user can turn off, in the order the inbox lists them. */
export const NOTIFY_SETTINGS = [
  {
    key: "notifyChapters",
    icon: BookOpenText,
    label: m.notifications_preference_chapters,
    hint: m.user_settings_notify_chapters_hint,
  },
  {
    key: "notifyReplies",
    icon: Comment,
    label: m.notifications_preference_replies,
    hint: m.user_settings_notify_replies_hint,
  },
  {
    key: "notifyLikes",
    icon: ThumbsUp,
    label: m.notifications_preference_upvotes,
    hint: m.user_settings_notify_upvotes_hint,
  },
  {
    key: "notifyFollows",
    icon: UserAdd,
    label: m.notifications_preference_follows,
    hint: m.user_settings_notify_follows_hint,
  },
] as const
