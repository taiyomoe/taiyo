import type { IconProps } from "@taiyomoe/ui/components/icons"
import type { ReactElement, ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { BookOpen, User, Users } from "@taiyomoe/ui/components/icons"
import { PodiumIllustration, UnpluggedIllustration } from "@taiyomoe/ui/components/illustrations"
import { Button } from "@taiyomoe/ui/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@taiyomoe/ui/components/ui/empty"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, containers, font, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useQueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query"
import type { RankingCategory, RankingPeriod } from "@/features/rankings/lib/rankings"
import type { Session } from "@/lib/session"
import {
  groupsRankingQueryOptions,
  type ReadersRanking,
  readersRankingQueryOptions,
  titlesRankingQueryOptions,
} from "@/features/rankings/api/rankings"
import { RankingPodium, RankingPodiumSkeleton } from "@/features/rankings/components/ranking-podium"
import {
  RankingRows,
  RankingRowsSkeleton,
  StandingInvite,
  StandingRow,
} from "@/features/rankings/components/ranking-rows"
import { flame } from "@/features/rankings/lib/podium.stylex"
import {
  formatCount,
  type RankedEntry,
  toGroupEntries,
  toGroupStanding,
  toReaderEntries,
  toReaderStanding,
  toTitleEntries,
} from "@/features/rankings/lib/ranking-entries"
import { useSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

type Viewer = Session["user"]

const CATEGORY = {
  readers: {
    icon: User,
    label: m.rankings_category_readers,
    description: m.rankings_readers_description,
    total: m.rankings_total_readers,
  },
  groups: {
    icon: Users,
    label: m.rankings_category_groups,
    description: m.rankings_groups_description,
    total: m.rankings_total_groups,
  },
  titles: {
    icon: BookOpen,
    label: m.rankings_category_titles,
    description: m.rankings_titles_description,
    total: m.rankings_total_titles,
  },
} satisfies Record<
  RankingCategory,
  {
    icon: (props: IconProps) => ReactElement
    label: () => string
    description: () => string
    total: () => string
  }
>

export const PERIOD_LABELS = {
  week: m.rankings_period_week,
  month: m.rankings_period_month,
  all: m.rankings_period_all,
} satisfies Record<RankingPeriod, () => string>

const EMPTY = {
  readers: {
    week: m.rankings_empty_readers_week,
    month: m.rankings_empty_readers_month,
    all: m.rankings_empty_readers_all,
  },
  groups: {
    week: m.rankings_empty_groups_week,
    month: m.rankings_empty_groups_month,
    all: m.rankings_empty_groups_all,
  },
  titles: {
    week: m.rankings_empty_titles_week,
    month: m.rankings_empty_titles_month,
    all: m.rankings_empty_titles_all,
  },
} satisfies Record<RankingCategory, Record<RankingPeriod, () => string>>
const styles = stylex.create({
  board: {
    gap: "1.75rem",
    containerType: "inline-size",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    gap: "1rem",
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
  },
  tile: {
    borderRadius: "1.125rem",
    alignItems: "center",
    backgroundImage: `linear-gradient(135deg, ${flame.deep}, ${flame.orange})`,
    boxShadow: `inset 0 1px color-mix(in srgb, ${colors.highlight} 25%, transparent), 0 10px 30px -10px color-mix(in srgb, ${colors.primary} 80%, transparent)`,
    color: colors.primaryForeground,
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    height: { default: "2.75rem", [containers.lg]: "3.375rem" },
    width: { default: "2.75rem", [containers.lg]: "3.375rem" },
  },
  tileIcon: {
    height: { default: "1.25rem", [containers.lg]: "1.5rem" },
    width: { default: "1.25rem", [containers.lg]: "1.5rem" },
  },
  heading: {
    flexBasis: "15rem",
    flexGrow: "1",
    flexShrink: "1",
    minWidth: 0,
  },
  title: {
    margin: 0,
    fontSize: { default: "1.25rem", [containers.lg]: "1.5rem" },
    fontWeight: 700,
    lineHeight: { default: "1.625rem", [containers.lg]: "1.875rem" },
  },
  description: {
    margin: 0,
    color: colors.mutedForeground,
    fontSize: "0.875rem",
    lineHeight: "1.25rem",
    marginTop: "0.25rem",
  },
  total: {
    gap: "0.625rem",
    alignItems: "baseline",
    display: "flex",
    minWidth: 0,
  },
  totalValue: {
    backgroundClip: "text",
    backgroundImage: `linear-gradient(180deg, ${flame.cream}, ${flame.orange} 60%, ${colors.primary})`,
    color: "transparent",
    fontFamily: font.mono,
    fontSize: { default: "1.75rem", [containers.lg]: "2.5rem" },
    fontVariantNumeric: "tabular-nums",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: { default: "2rem", [containers.lg]: "2.75rem" },
    overflowWrap: "anywhere",
  },
  totalLabel: {
    color: colors.mutedForeground,
    fontSize: "0.8125rem",
    fontWeight: 600,
    letterSpacing: "0.04em",
    lineHeight: "1rem",
    textTransform: "uppercase",
  },
  empty: {
    borderRadius: radius.xxl,
    paddingBlock: "3rem",
    backgroundColor: `color-mix(in srgb, ${colors.card} 70%, transparent)`,
    boxShadow: `inset 0 0 0 1px ${colors.border}`,
  },
  // The skeleton's header is built from the header's own boxes, with text lines one line-height
  // tall in the header's own typography (`Skeleton text`), so the loaded board does not move.
  skeletonTile: {
    borderRadius: "1.125rem",
    flexShrink: 0,
    height: { default: "2.75rem", [containers.lg]: "3.375rem" },
    width: { default: "2.75rem", [containers.lg]: "3.375rem" },
  },
})

function BoardView({
  category,
  period,
  total,
  entries,
  standing,
  entrance,
}: {
  category: RankingCategory
  period: RankingPeriod
  total: number
  entries: readonly RankedEntry[]
  standing?: ReactNode
  entrance: boolean
}) {
  const { icon: Icon, label, description, total: totalLabel } = CATEGORY[category]

  return (
    <section aria-labelledby="ranking-board-title" sx={styles.board}>
      <div sx={styles.header}>
        <span aria-hidden sx={styles.tile}>
          <Icon {...stylex.props(styles.tileIcon)} />
        </span>
        <div sx={styles.heading}>
          <h2 id="ranking-board-title" sx={styles.title}>
            {label()}
          </h2>
          <p sx={styles.description}>
            {description()} · {PERIOD_LABELS[period]()}
          </p>
        </div>
        <div sx={styles.total}>
          <span sx={styles.totalValue}>{formatCount(total)}</span>
          <span sx={styles.totalLabel}>{totalLabel()}</span>
        </div>
      </div>
      {entries.length === 0 ? (
        <Empty sx={styles.empty}>
          <EmptyHeader>
            <EmptyMedia>
              <PodiumIllustration />
            </EmptyMedia>
            <EmptyTitle>{EMPTY[category][period]()}</EmptyTitle>
            <EmptyDescription>{m.rankings_empty_description()}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <RankingPodium category={category} entrance={entrance} entries={entries} />
          <RankingRows category={category} entrance={entrance} entries={entries}>
            {standing}
          </RankingRows>
        </>
      )}
      {entries.length === 0 ? standing : null}
    </section>
  )
}

const EMPTY_STANDING = {
  week: m.rankings_me_empty_week,
  month: m.rankings_me_empty_month,
  all: m.rankings_me_empty_all,
} satisfies Record<RankingPeriod, () => string>

function ReaderStanding({
  ranking,
  period,
  viewer,
}: {
  ranking: ReadersRanking
  period: RankingPeriod
  viewer: Viewer
}) {
  const standing = toReaderStanding(ranking, {
    id: viewer.id,
    displayUsername: viewer.displayUsername ?? viewer.name,
    image: viewer.image ?? null,
    avatarBorder: viewer.avatarBorder ?? null,
  })

  if (standing === null) {
    return (
      <StandingInvite
        action={{ label: m.rankings_me_empty_action(), to: "/latest" }}
        description={EMPTY_STANDING[period]()}
        icon={<BookOpen />}
        title={m.rankings_me_empty_title()}
      />
    )
  }

  return <StandingRow category="readers" standing={standing} />
}

type BoardProps = { period: RankingPeriod; viewer: Viewer; entrance: boolean }

function ReadersBoard({ period, viewer, entrance }: BoardProps) {
  const { data } = useSuspenseQuery(readersRankingQueryOptions(period, viewer.id))

  return (
    <BoardView
      category="readers"
      entrance={entrance}
      entries={toReaderEntries(data)}
      period={period}
      standing={<ReaderStanding period={period} ranking={data} viewer={viewer} />}
      total={data.total}
    />
  )
}

function GroupsBoard({ period, viewer, entrance }: BoardProps) {
  const { data } = useSuspenseQuery(groupsRankingQueryOptions(period, viewer.id))
  const standing = toGroupStanding(data)

  return (
    <BoardView
      category="groups"
      entrance={entrance}
      entries={toGroupEntries(data)}
      period={period}
      standing={standing === null ? null : <StandingRow category="groups" standing={standing} />}
      total={data.total}
    />
  )
}

function TitlesBoard({ period, entrance }: Omit<BoardProps, "viewer">) {
  const contentRatings = useSettings().contentRating
  const { data } = useSuspenseQuery(titlesRankingQueryOptions(period, contentRatings))

  return (
    <BoardView
      category="titles"
      entrance={entrance}
      entries={toTitleEntries(data)}
      period={period}
      total={data.total}
    />
  )
}

export function RankingBoard({
  category,
  ...props
}: BoardProps & {
  category: RankingCategory
}) {
  if (category === "readers") {
    return <ReadersBoard {...props} />
  }

  return category === "groups" ? <GroupsBoard {...props} /> : <TitlesBoard {...props} />
}

export function RankingBoardSkeleton({ category }: { category: RankingCategory }) {
  return (
    <div aria-busy aria-label={m.rankings_loading()} role="status" sx={styles.board}>
      <div aria-hidden sx={styles.header}>
        <Skeleton sx={styles.skeletonTile} />
        <div sx={styles.heading}>
          <Skeleton style={{ width: "min(9rem, 60%)" }} sx={styles.title} text />
          <Skeleton style={{ width: "min(18rem, 90%)" }} sx={styles.description} text />
        </div>
        <div sx={styles.total}>
          <Skeleton style={{ width: "4.5rem" }} sx={styles.totalValue} text />
          <Skeleton style={{ width: "5rem" }} sx={styles.totalLabel} text />
        </div>
      </div>
      <RankingPodiumSkeleton category={category} />
      <RankingRowsSkeleton category={category} />
    </div>
  )
}

export function RankingBoardError({ reset: retry }: { reset: () => void }) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Empty sx={styles.empty}>
      <EmptyHeader>
        <EmptyMedia>
          <UnpluggedIllustration />
        </EmptyMedia>
        <EmptyTitle>{m.rankings_error_title()}</EmptyTitle>
        <EmptyDescription>{m.rankings_error_description()}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          onClick={() => {
            reset()
            retry()
          }}
          variant="outline"
        >
          {m.rankings_error_retry()}
        </Button>
      </EmptyContent>
    </Empty>
  )
}
