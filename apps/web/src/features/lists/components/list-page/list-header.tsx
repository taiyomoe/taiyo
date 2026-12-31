import * as stylex from "@stylexjs/stylex"
import { Edit, Lock } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, font, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { ListDetail } from "@/features/lists/api/lists"
import { Pill } from "@/components/badges/pill"
import { TimeAgo } from "@/components/time/time-ago"
import { ListCoverStack } from "@/features/lists/components/list-cover-stack"
import { ListOwner } from "@/features/lists/components/list-owner"
import { ListVoteButton } from "@/features/lists/components/list-vote-button"
import { formatTitleCount } from "@/features/lists/lib/list-labels"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  header: {
    gap: { default: "1.25rem", [breakpoints.md]: "2rem" },
    alignItems: { default: "flex-start", [breakpoints.md]: "flex-end" },
    display: "flex",
    flexDirection: { default: "column", [breakpoints.md]: "row" },
  },
  covers: {
    paddingInlineEnd: "0.5rem",
  },
  info: {
    gap: "0.75rem",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  name: {
    margin: 0,
    fontFamily: sceneFont.display,
    fontSize: { default: "1.875rem", [breakpoints.md]: "2.5rem" },
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    overflowWrap: "anywhere",
  },
  description: {
    margin: 0,
    color: `color-mix(in srgb, ${colors.foreground} 78%, transparent)`,
    lineHeight: 1.55,
    whiteSpace: "pre-line",
    maxWidth: "48rem",
  },
  meta: {
    gap: "0.5rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    flexWrap: "wrap",
    fontSize: "0.875rem",
  },
  badge: {
    alignSelf: "flex-start",
  },
  actions: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
    flexShrink: 0,
  },
  // The placeholder takes the header's boxes: a full stack of four large covers (6.5rem wide, 2:3,
  // each overlapping the previous by 4.25rem) with its end padding, text lines one line-height tall
  // in the header's own type, the owner's large avatar and the vote button.
  skeletonCovers: {
    borderRadius: radius.lg,
    flexShrink: 0,
    height: "calc(6.5rem * 3 / 2)",
    width: "calc(6.5rem + 3 * (6.5rem - 4.25rem) + 0.5rem)",
  },
  // The meta row is as tall as the owner's large 1.75rem avatar, which stands taller than its text.
  skeletonMeta: {
    height: "1.75rem",
  },
  skeletonButton: {
    borderRadius: radius.full,
    height: { default: "2.25rem", [breakpoints.sm]: "2rem" },
    width: "4rem",
  },
})

export function ListHeader({
  list,
  canEdit,
}: {
  list: ListDetail
  /** Its owner, or a moderator or admin on a public list. */
  canEdit: boolean
}) {
  return (
    <header sx={styles.header}>
      <ListCoverStack coverUrls={list.coverUrls} size="lg" sx={styles.covers} />
      <div sx={styles.info}>
        {list.visibility === "PRIVATE" ? (
          <span sx={styles.badge}>
            <Pill icon={Lock} variant="secondary">
              {m.lists_private()}
            </Pill>
          </span>
        ) : null}
        <h1 sx={styles.name}>{list.name}</h1>
        {list.description === null || list.description === "" ? null : (
          <p sx={styles.description}>{list.description}</p>
        )}
        <div sx={styles.meta}>
          <ListOwner owner={list.owner} size="lg" />
          <span aria-hidden>·</span>
          <span>{formatTitleCount(list.itemCount)}</span>
          <span aria-hidden>·</span>
          <span>
            {m.list_updated()} <TimeAgo date={list.updatedAt} />
          </span>
        </div>
      </div>
      <div sx={styles.actions}>
        {list.visibility === "PUBLIC" ? <ListVoteButton list={list} size="default" /> : null}
        {canEdit ? (
          <Button
            render={<Link params={{ listId: list.id }} to="/lists/$listId/edit" />}
            variant="outline"
          >
            <Edit />
            {m.list_edit()}
          </Button>
        ) : null}
      </div>
    </header>
  )
}

export function ListHeaderSkeleton() {
  return (
    <div aria-hidden sx={styles.header}>
      <Skeleton sx={styles.skeletonCovers} />
      <div sx={styles.info}>
        <Skeleton style={{ width: "min(24rem, 80%)" }} sx={styles.name} text />
        <div sx={[styles.meta, styles.skeletonMeta]}>
          <Skeleton style={{ width: "14rem" }} text />
        </div>
      </div>
      <div sx={styles.actions}>
        <Skeleton sx={styles.skeletonButton} />
      </div>
    </div>
  )
}
