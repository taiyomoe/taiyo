import * as stylex from "@stylexjs/stylex"
import { colors, font, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { getRouteApi } from "@tanstack/react-router"
import { useState } from "react"
import type { UserProfile } from "@/features/users/api/profile"
import { FollowListDialog } from "@/features/users/components/profile/dialogs/follow-list-dialog"
import { isSingular } from "@/lib/plural"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const styles = stylex.create({
  root: {
    margin: 0,
    padding: 0,
    listStyle: "none",
    columnGap: "1.25rem",
    display: "flex",
    flexWrap: "wrap",
    rowGap: "0.25rem",
  },
  stat: {
    padding: 0,
    borderStyle: "none",
    gap: "0.3125rem",
    alignItems: "baseline",
    backgroundColor: "transparent",
    color: {
      default: colors.mutedForeground,
      ":hover": `color-mix(in srgb, ${colors.foreground} 75%, ${colors.background})`,
    },
    cursor: "pointer",
    display: "inline-flex",
    fontFamily: "inherit",
    fontSize: "0.9375rem",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    touchAction: "manipulation",
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: motion.press,
    transitionProperty: "color, transform",
    transitionTimingFunction: motion.easeOut,
    // A long press on a count opens its list; it shouldn't select the label instead.
    userSelect: "none",
  },
  value: {
    color: colors.foreground,
    fontFamily: font.mono,
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
  },
})
const routeApi = getRouteApi("/_authed/users/$username")

export function ProfileStats({ profile }: { profile: UserProfile }) {
  const [followList, setFollowList] = useState<"followers" | "following" | null>(null)
  const navigate = routeApi.useNavigate()
  // The page's locale rather than the runtime's default, so the server and the browser print the
  // same digits and the counts keep their width through hydration.
  const compact = new Intl.NumberFormat(getLocale(), {
    notation: "compact",
    maximumFractionDigits: 1,
  })
  const stats = [
    {
      value: profile.followerCount,
      label: isSingular(profile.followerCount)
        ? m.profile_follower_title()
        : m.profile_followers_title(),
      onClick: () => {
        setFollowList("followers")
      },
    },
    {
      value: profile.followingCount,
      label: m.profile_following_title(),
      onClick: () => {
        setFollowList("following")
      },
    },
    {
      value: profile.achievementCount,
      label: isSingular(profile.achievementCount)
        ? m.profile_achievement_title()
        : m.profile_achievements_title(),
      onClick: () => {
        void navigate({ resetScroll: false, search: { tab: "achievements" } })
      },
    },
  ]

  return (
    <>
      <ul sx={styles.root}>
        {stats.map(({ value, label, onClick }) => (
          <li key={label}>
            <button onClick={onClick} sx={styles.stat} type="button">
              <span sx={styles.value}>{compact.format(value)}</span>
              {label}
            </button>
          </li>
        ))}
      </ul>
      <FollowListDialog
        counts={{ followers: profile.followerCount, following: profile.followingCount }}
        direction={followList}
        hiddenFor={profile.followingHidden ? profile.displayUsername : null}
        onClose={() => {
          setFollowList(null)
        }}
        userId={profile.id}
      />
    </>
  )
}
