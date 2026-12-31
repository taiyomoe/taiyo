import * as stylex from "@stylexjs/stylex"
import { Avatar, AvatarFallback, AvatarImage } from "@taiyomoe/ui/components/ui/avatar"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, font, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import type { DashboardOverview } from "@/features/dashboard/api/overview"
import { AvatarBorder } from "@/components/avatar-border/avatar-border"
import { getDisplayName, UserLink } from "@/components/user-name/user-link"
import { SkeletonText } from "@/features/catalog/components/shared/catalog-skeletons"
import { CardNote } from "@/features/dashboard/components/overview/card-note"
import { formatTime } from "@/features/dashboard/lib/format"
import { useNow } from "@/hooks/use-now"
import { initialOf } from "@/lib/initials"
import { m } from "@/paraglide/messages"

type Activity = DashboardOverview["recentActivity"][number]

const TONES = [colors.chart1, colors.chart5, colors.chart3, colors.chart2, colors.chart4]
const styles = stylex.create({
  list: {
    margin: 0,
    padding: 0,
    gap: "1.125rem",
    listStyle: "none",
    display: "flex",
    flexDirection: "column",
  },
  row: {
    gap: "0.875rem",
    alignItems: "flex-start",
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr) auto",
  },
  avatar: {
    fontSize: "0.875rem",
    fontWeight: 700,
    height: "2.25rem",
    width: "2.25rem",
  },
  fallback: {
    color: colors.primaryForeground,
  },
  text: {
    margin: 0,
    fontSize: "0.9375rem",
    lineHeight: "1.375rem",
    overflowWrap: "anywhere",
  },
  actor: {
    fontWeight: 600,
  },
  time: {
    color: colors.mutedForeground,
    fontFamily: font.mono,
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
    lineHeight: "1.375rem",
    whiteSpace: "nowrap",
  },
  avatarSkeleton: {
    borderRadius: radius.full,
    height: "2.25rem",
    width: "2.25rem",
  },
})
const describe = ({ kind, count, media }: Activity) => {
  const title = media.title ?? m.media_untitled()

  if (kind === "MEDIA_CREATED") {
    return m.dashboard_activity_media_created({ title })
  }

  if (kind === "COVERS_UPLOADED") {
    return count === 1
      ? m.dashboard_activity_cover_uploaded({ title })
      : m.dashboard_activity_covers_uploaded({ count, title })
  }

  return count === 1
    ? m.dashboard_activity_chapter_uploaded({ title })
    : m.dashboard_activity_chapters_uploaded({ count, title })
}
const toneFor = (id: string) =>
  TONES[Number.parseInt(id.slice(0, 8), 16) % TONES.length] ?? colors.primary

export function RecentActivity({ overview: { recentActivity } }: { overview: DashboardOverview }) {
  const now = useNow()

  if (recentActivity.length === 0) {
    return <CardNote>{m.dashboard_empty_activity()}</CardNote>
  }

  return (
    <ol sx={styles.list}>
      {recentActivity.map((activity) => (
        <li key={`${activity.kind}-${activity.actor.id}-${activity.at}`} sx={styles.row}>
          <AvatarBorder border={activity.actor.avatarBorder}>
            <Avatar sx={styles.avatar}>
              {activity.actor.image === null || activity.actor.image === "" ? null : (
                <AvatarImage alt="" src={activity.actor.image} />
              )}
              <AvatarFallback
                style={{ backgroundColor: toneFor(activity.actor.id) }}
                sx={styles.fallback}
              >
                {initialOf(getDisplayName(activity.actor))}
              </AvatarFallback>
            </Avatar>
          </AvatarBorder>
          <p sx={styles.text}>
            <span sx={styles.actor}>
              <UserLink user={activity.actor} />
            </span>{" "}
            {describe(activity)}
          </p>
          <time dateTime={activity.at} sx={styles.time}>
            {formatTime(activity.at, now)}
          </time>
        </li>
      ))}
    </ol>
  )
}

// The overview lists the six latest events, and any active site has six.
const MAX_ACTIVITY = 6

/** The feed while it loads: full-length, each row an avatar and a sentence on two lines. */
export function RecentActivitySkeleton() {
  return (
    <ol aria-busy sx={styles.list}>
      {Array.from({ length: MAX_ACTIVITY }, (_, index) => (
        <li key={index} sx={styles.row}>
          <Skeleton sx={styles.avatarSkeleton} />
          <div sx={styles.text}>
            <SkeletonText width="92%" />
            <SkeletonText width={`${58 - index * 4}%`} />
          </div>
          <span sx={styles.time}>
            <SkeletonText width="2.5rem" />
          </span>
        </li>
      ))}
    </ol>
  )
}
