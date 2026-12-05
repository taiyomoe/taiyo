import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import {
  breakpoints,
  colors,
  consts,
  font,
  motion,
  radius,
} from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import type { ListSummary } from "@/features/lists/api/lists"
import { ListCoverStack } from "@/features/lists/components/list-cover-stack"
import { ListOwner } from "@/features/lists/components/list-owner"
import { ListVoteButton } from "@/features/lists/components/list-vote-button"
import { formatTitleCount } from "@/features/lists/lib/list-labels"

const PADDING = "0.75rem"
const styles = stylex.create({
  row: {
    padding: PADDING,
    borderColor: colors.border,
    borderRadius: `calc(${radius.sm} + ${PADDING} + 1px)`,
    borderStyle: "solid",
    borderWidth: 1,
    gap: { default: "0.875rem", [breakpoints.sm]: "1.125rem" },
    alignItems: "center",
    backgroundColor: {
      default: colors.card,
      ":hover": {
        default: null,
        [consts.hover]: `color-mix(in srgb, ${colors.foreground} 4%, ${colors.card})`,
      },
    },
    display: "flex",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":has(> div > a:first-child:focus-visible)": "solid" },
    outlineWidth: 2,
    paddingInlineStart: { default: PADDING, [breakpoints.sm]: "1rem" },
    position: "relative",
    transitionDuration: motion.hover,
    transitionProperty: "background-color",
    transitionTimingFunction: "ease",
  },
  rank: {
    color: colors.mutedForeground,
    flexShrink: 0,
    fontFamily: font.mono,
    fontSize: "0.875rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
    textAlign: "end",
    minWidth: "1.75rem",
  },
  podium: {
    color: `color-mix(in srgb, ${colors.primary} 80%, ${colors.foreground})`,
  },
  body: {
    gap: "0.3125rem",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  name: {
    overflow: "hidden",
    textDecoration: "none",
    color: colors.foreground,
    fontSize: "1rem",
    fontWeight: 650,
    outlineStyle: "none",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    "::after": {
      inset: 0,
      borderRadius: "inherit",
      content: '""',
      position: "absolute",
    },
  },
  description: {
    margin: 0,
    overflow: "hidden",
    color: colors.mutedForeground,
    display: { default: "none", [breakpoints.sm]: "block" },
    fontSize: "0.875rem",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  meta: {
    gap: "0.5rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    fontSize: "0.8125rem",
    minWidth: 0,
  },
  count: {
    flexShrink: 0,
  },
  covers: {
    display: { default: "none", [breakpoints.sm]: "flex" },
  },
  // Placeholder text lines are one line-height tall in the row's own type, and the vote button
  // keeps its size, so a loaded row keeps its height.
  skeletonCovers: {
    borderRadius: radius.sm,
    flexShrink: 0,
    height: "4.125rem",
    width: "5.25rem",
  },
  // The description's own breakpoint, with the flex display the text skeleton centres its bar
  // with: on a phone the row leaves the description out, and so does the placeholder.
  skeletonDescription: {
    display: { default: "none", [breakpoints.sm]: "flex" },
  },
  skeletonAvatar: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: "1.375rem",
    width: "1.375rem",
  },
  skeletonVote: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: { default: "2rem", [breakpoints.sm]: "1.75rem" },
    width: "3.5rem",
  },
})

export function TopListRow({ list, rank }: { list: ListSummary; rank: number }) {
  return (
    <li sx={styles.row}>
      <span sx={[styles.rank, rank <= 3 && styles.podium]}>{rank}</span>
      <ListCoverStack coverUrls={list.coverUrls} size="sm" sx={styles.covers} />
      <div sx={styles.body}>
        <Link
          params={{ listId: list.id }}
          title={list.name}
          to="/lists/$listId"
          {...stylex.props(styles.name)}
        >
          {list.name}
        </Link>
        {list.description === null || list.description === "" ? null : (
          <p sx={styles.description}>{list.description}</p>
        )}
        <div sx={styles.meta}>
          <ListOwner owner={list.owner} />
          <span aria-hidden>·</span>
          <span sx={styles.count}>{formatTitleCount(list.itemCount)}</span>
        </div>
      </div>
      <ListVoteButton list={list} />
    </li>
  )
}

export function TopListRowSkeleton() {
  return (
    <li sx={styles.row}>
      <span sx={styles.rank} />
      <Skeleton sx={[styles.skeletonCovers, styles.covers]} />
      <div sx={styles.body}>
        <Skeleton style={{ width: "min(14rem, 60%)" }} sx={styles.name} text />
        <Skeleton
          style={{ width: "min(20rem, 80%)" }}
          sx={[styles.description, styles.skeletonDescription]}
          text
        />
        <div sx={styles.meta}>
          <Skeleton sx={styles.skeletonAvatar} />
          <Skeleton style={{ width: "6rem" }} text />
        </div>
      </div>
      <Skeleton sx={styles.skeletonVote} />
    </li>
  )
}
