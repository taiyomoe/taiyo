import type { IconProps } from "@taiyomoe/ui/components/icons"
import type { ReactElement, ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import {
  BookOpenText,
  Comment,
  Flag,
  List,
  Medal,
  ThumbsUp,
  Trophy,
  User,
  UserAdd,
} from "@taiyomoe/ui/components/icons"
import { colors, font } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { Fragment } from "react"
import type { Notification } from "@/features/notifications/api/notifications"
import { ACHIEVEMENT_LABELS } from "@/features/users/lib/achievement-labels"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

type NotificationOf = { [Type in Notification["type"]]: Extract<Notification, { type: Type }> }
type CommentTarget = Extract<Notification, { type: "COMMENT_REPLY" }>["comment"]["target"]
type Actors = Extract<Notification, { type: "FOLLOW" }>["actors"]
type Report = Extract<Notification, { type: "REPORT_REVIEWED" }>["report"]
type ProfileField = Extract<Notification, { type: "PROFILE_MODERATED" }>["fields"][number]
/** What the link that opens a notification carries besides its destination. */
type LinkProps = ReturnType<typeof stylex.props> & {
  children?: ReactNode
  onClick?: () => void
  "aria-label"?: string
  "data-primary"?: string
}
type Kind<N extends Notification> = {
  icon: (props: IconProps) => ReactElement
  label: () => string
  /** The words of the notification, with its names in bold. */
  text: (notification: N, viewerId: string) => ReactNode
  /** The link that opens the notification, or null once what it is about is gone. */
  link: (notification: N, props: LinkProps, viewerUsername: string) => ReactElement | null
}

const styles = stylex.create({
  strong: {
    color: colors.foreground,
    fontWeight: 650,
  },
  chapter: {
    color: colors.mutedForeground,
    fontFamily: font.mono,
    fontSize: "0.92em",
    fontWeight: 400,
    whiteSpace: "nowrap",
  },
})
/**
 * Fills a message whose placeholders are rich. The message is rendered with each
 * placeholder kept as `{name}`, then split on them, so translations keep their word order.
 */
const richMessage = (template: string, values: Record<string, ReactNode>) => {
  let offset = 0
  const nodes = new Map(Object.entries(values))

  return template
    .split(/(\{\w+\})/)
    .filter((part) => part !== "")
    .map((part) => {
      const key = /^\{(\w+)\}$/.exec(part)?.[1]
      const start = offset

      offset += part.length

      return <Fragment key={start}>{key === undefined ? part : nodes.get(key)}</Fragment>
    })
}
const Strong = ({ children }: { children: ReactNode }) => (
  <strong sx={styles.strong}>{children}</strong>
)
const points = (value: number) => (
  <Strong>{m.notifications_points({ points: value.toLocaleString(getLocale()) })}</Strong>
)
const targetLabel = (target: CommentTarget, viewerId: string) => {
  if (target.type === "USER") {
    return target.id === viewerId
      ? m.notifications_target_own_profile()
      : m.notifications_target_profile({ name: target.title ?? target.username ?? "" })
  }

  return target.title ?? m.notifications_target_unknown()
}
const targetNode = (target: CommentTarget, viewerId: string) => (
  <>
    <Strong>{targetLabel(target, viewerId)}</Strong>
    {target.chapterNumber === null ? null : (
      <>
        {" "}
        <span sx={styles.chapter}>
          {m.notifications_chapter_number({ number: target.chapterNumber })}
        </span>
      </>
    )}
  </>
)
const PROFILE_FIELDS = {
  displayUsername: m.notifications_profile_field_display_name,
  about: m.notifications_profile_field_about,
  city: m.notifications_profile_field_city,
  avatar: m.notifications_profile_field_avatar,
  banner: m.notifications_profile_field_banner,
} satisfies Record<ProfileField, () => string>
/** What a report was about, named as precisely as what is left of it allows. */
const reportTargetNode = (report: Report, viewerId: string) => {
  if (report.kind === "PAGE") {
    return report.chapter === null
      ? m.notifications_report_page_unknown()
      : richMessage(m.notifications_report_page({ target: "{target}" }), {
          target: targetNode(
            {
              type: "CHAPTER",
              id: report.chapter.id,
              username: null,
              title: report.chapter.mediaTitle,
              chapterNumber: report.chapter.number,
            },
            viewerId,
          ),
        })
  }

  if (report.kind === "COMMENT") {
    const target = report.comment?.target ?? null

    return target === null
      ? m.notifications_report_comment_unknown()
      : richMessage(m.notifications_report_comment({ target: "{target}" }), {
          target: targetNode(target, viewerId),
        })
  }

  if (report.kind === "GROUP") {
    return report.group === null ? (
      m.notifications_report_group_unknown()
    ) : (
      <Strong>{report.group.name}</Strong>
    )
  }

  return report.user === null ? (
    m.notifications_report_profile_unknown()
  ) : (
    <Strong>{m.notifications_target_profile({ name: report.user.displayUsername })}</Strong>
  )
}
/** "Sora", "Sora and Mina", "Sora and 13 others": the people behind a gathered notification. */
const actorsText = (
  actors: Actors,
  templates: { one: () => string; two: () => string; many: () => string },
) => {
  const [first, second] = actors.latest
  const name = <Strong>{first?.displayUsername ?? ""}</Strong>

  if (actors.count === 1 || first === undefined) {
    return richMessage(templates.one(), { name })
  }

  if (actors.count === 2 && second !== undefined) {
    return richMessage(templates.two(), { name, other: <Strong>{second.displayUsername}</Strong> })
  }

  return richMessage(templates.many(), {
    name,
    count: <Strong>{(actors.count - 1).toLocaleString(getLocale())}</Strong>,
  })
}

/** Opens a comment in its thread, wherever the thread lives. */
export function CommentLink({
  target,
  commentId,
  ...props
}: LinkProps & { target: CommentTarget; commentId: string }) {
  if (target.type === "MEDIA") {
    return (
      <Link
        {...props}
        params={{ mediaId: target.id }}
        search={{ tab: "comments", comment: commentId }}
        to="/media/$mediaId"
      />
    )
  }

  if (target.type === "CHAPTER") {
    return (
      <Link
        {...props}
        params={{ chapterId: target.id }}
        search={{ comment: commentId }}
        to="/chapters/$chapterId"
      />
    )
  }

  if (target.type === "GROUP") {
    return (
      <Link
        {...props}
        params={{ groupId: target.id }}
        search={{ tab: "comments", comment: commentId }}
        to="/groups/$groupId"
      />
    )
  }

  return (
    <Link
      {...props}
      params={{ username: target.username ?? "" }}
      search={{ tab: "comments", comment: commentId }}
      to="/users/$username"
    />
  )
}

/** Each type's icon, label, text and link: a type missing here fails the type check. */
const KINDS: { [Type in Notification["type"]]: Kind<NotificationOf[Type]> } = {
  CHAPTER_PUBLISHED: {
    icon: BookOpenText,
    label: m.notifications_label_chapter,
    text: ({ chapter }) => {
      const title = chapter.mediaTitle ?? m.notifications_untitled_media()

      return <span title={title}>{title}</span>
    },
    link: ({ chapter }, props) => (
      <Link {...props} params={{ chapterId: chapter.id }} to="/chapters/$chapterId" />
    ),
  },
  COMMENT_REPLY: {
    icon: Comment,
    label: m.notifications_label_reply,
    text: ({ comment }, viewerId) =>
      richMessage(m.notifications_reply_text({ name: "{name}", target: "{target}" }), {
        name: <Strong>{comment.author.displayUsername}</Strong>,
        target: targetNode(comment.target, viewerId),
      }),
    link: ({ comment }, props) => (
      <CommentLink {...props} commentId={comment.id} target={comment.target} />
    ),
  },
  COMMENT_LIKE: {
    icon: ThumbsUp,
    label: m.notifications_label_upvotes,
    text: ({ comment, upvoteCount }, viewerId) => {
      const count = upvoteCount.toLocaleString(getLocale())

      return richMessage(m.notifications_upvotes({ readers: "{readers}", target: "{target}" }), {
        readers: (
          <Strong>
            {upvoteCount === 1
              ? m.notifications_readers_one({ count })
              : m.notifications_readers_many({ count })}
          </Strong>
        ),
        target: targetNode(comment.target, viewerId),
      })
    },
    link: ({ comment }, props) => (
      <CommentLink {...props} commentId={comment.id} target={comment.target} />
    ),
  },
  FOLLOW: {
    icon: UserAdd,
    label: m.notifications_label_follow,
    text: ({ actors }) =>
      actorsText(actors, {
        one: () => m.notifications_follows_one({ name: "{name}" }),
        two: () => m.notifications_follows_two({ name: "{name}", other: "{other}" }),
        many: () => m.notifications_follows_many({ name: "{name}", count: "{count}" }),
      }),
    link: ({ actors }, props) => (
      <Link
        {...props}
        params={{ username: actors.latest[0]?.username ?? "" }}
        to="/users/$username"
      />
    ),
  },
  RANKING_REWARD: {
    icon: Trophy,
    label: m.notifications_label_ranking,
    text: ({ ranking }) => {
      const template =
        ranking.period === "WEEK" ? m.notifications_ranking_week : m.notifications_ranking_month

      return richMessage(template({ rank: "{rank}", points: "{points}" }), {
        rank: (
          <Strong>
            {m.notifications_ranking_rank({ rank: ranking.rank.toLocaleString(getLocale()) })}
          </Strong>
        ),
        points: points(ranking.points),
      })
    },
    link: ({ ranking }, props) => (
      <Link
        {...props}
        search={{ period: ranking.period === "WEEK" ? "week" : "month" }}
        to="/rankings"
      />
    ),
  },
  ACHIEVEMENT_EARNED: {
    icon: Medal,
    label: m.notifications_label_achievement,
    text: ({ achievement }) => {
      const name = <Strong>{ACHIEVEMENT_LABELS[achievement.key].name()}</Strong>

      return achievement.points === 0
        ? richMessage(m.notifications_achievement({ name: "{name}" }), { name })
        : richMessage(m.notifications_achievement_points({ name: "{name}", points: "{points}" }), {
            name,
            points: points(achievement.points),
          })
    },
    link: (_, props, viewerUsername) => (
      <Link
        {...props}
        params={{ username: viewerUsername }}
        search={{ tab: "achievements" }}
        to="/users/$username"
      />
    ),
  },
  LIST_MODERATED: {
    icon: List,
    label: m.notifications_label_list,
    text: ({ action, list }) => {
      const template =
        action === "DELETED" ? m.notifications_list_deleted : m.notifications_list_updated

      return richMessage(template({ list: "{list}" }), { list: <Strong>{list.name}</Strong> })
    },
    link: ({ list }, props) =>
      list.deleted ? null : <Link {...props} params={{ listId: list.id }} to="/lists/$listId" />,
  },
  PROFILE_MODERATED: {
    icon: User,
    label: m.notifications_label_profile,
    text: ({ fields }) => {
      // Avatars and banners can only be removed, the other fields are edited.
      const template = fields.every((field) => field === "avatar" || field === "banner")
        ? m.notifications_profile_removed
        : m.notifications_profile_changed
      const names = new Intl.ListFormat(getLocale(), { type: "conjunction" }).format(
        fields.map((field) => PROFILE_FIELDS[field]()),
      )

      return richMessage(template({ fields: "{fields}" }), { fields: <Strong>{names}</Strong> })
    },
    link: (_, props, viewerUsername) => (
      <Link {...props} params={{ username: viewerUsername }} to="/users/$username" />
    ),
  },
  REPORT_REVIEWED: {
    icon: Flag,
    label: m.notifications_label_report,
    text: ({ report }, viewerId) => {
      const target = reportTargetNode(report, viewerId)

      if (report.points > 0) {
        return richMessage(
          m.notifications_report_resolved_points({ target: "{target}", points: "{points}" }),
          { target, points: points(report.points) },
        )
      }

      const template =
        report.outcome === "RESOLVED"
          ? m.notifications_report_resolved
          : m.notifications_report_dismissed

      return richMessage(template({ target: "{target}" }), { target })
    },
    link: ({ report }, props) => {
      if (report.kind === "PAGE") {
        return report.chapter === null || report.chapter.deleted ? null : (
          <Link {...props} params={{ chapterId: report.chapter.id }} to="/chapters/$chapterId" />
        )
      }

      if (report.kind === "COMMENT") {
        return report.comment === null ||
          report.comment.deleted ||
          report.comment.target === null ? null : (
          <CommentLink {...props} commentId={report.comment.id} target={report.comment.target} />
        )
      }

      if (report.kind === "GROUP") {
        return report.group === null || report.group.deleted ? null : (
          <Link {...props} params={{ groupId: report.group.id }} to="/groups/$groupId" />
        )
      }

      return report.user === null ? null : (
        <Link {...props} params={{ username: report.user.username }} to="/users/$username" />
      )
    },
  },
}

/** The kind of a notification, typed for that notification. */
export const kindOf = <Type extends Notification["type"]>(
  notification: NotificationOf[Type] & { type: Type },
): Kind<NotificationOf[Type]> => KINDS[notification.type]
