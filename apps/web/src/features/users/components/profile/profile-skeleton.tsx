import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { navbarBleed } from "@/components/shell/navbar-bleed"
import { profileStyles } from "@/features/users/components/profile/profile-styles"

// Every block mirrors the box the header renders (`profile-header.tsx`): text lines are set in
// the header's own type, so the page doesn't grow when the profile arrives.
const styles = stylex.create({
  banner: {
    borderRadius: 0,
    aspectRatio: "3 / 1",
    maxHeight: "18rem",
    width: "100%",
  },
  header: {
    gap: "1rem",
    display: "flex",
    flexDirection: "column",
  },
  top: {
    gap: "1rem",
    alignItems: "flex-start",
    display: "flex",
    justifyContent: "space-between",
  },
  avatarFrame: {
    padding: "0.25rem",
    borderRadius: radius.full,
    backgroundColor: colors.background,
    display: "inline-block",
    flexShrink: 0,
    position: "relative",
    zIndex: 1,
    marginTop: { default: "-3rem", [breakpoints.md]: "-4.25rem" },
  },
  avatar: {
    borderRadius: radius.full,
    height: { default: "5.5rem", [breakpoints.md]: "8rem" },
    width: { default: "5.5rem", [breakpoints.md]: "8rem" },
  },
  action: {
    borderRadius: radius.full,
    height: { default: "2.25rem", [breakpoints.sm]: "2rem" },
    marginTop: "0.875rem",
    width: "6.5rem",
  },
  identity: {
    gap: "0.5rem",
    display: "flex",
    flexDirection: "column",
  },
  name: {
    width: "min(18rem, 70%)",
  },
  // The meta row and the stats are 0.9375rem text on the line height they inherit.
  text: {
    fontSize: "0.9375rem",
  },
  handle: {
    width: "min(9rem, 40%)",
  },
  meta: {
    width: "min(16rem, 70%)",
  },
  stats: {
    width: "min(20rem, 85%)",
  },
  // The underline tab list: a tab's height plus the 1px rule under it.
  tabs: {
    height: { default: "calc(2.25rem + 1px)", [breakpoints.sm]: "calc(2rem + 1px)" },
    width: "min(32rem, 100%)",
  },
})

export function ProfileSkeleton() {
  return (
    <div aria-hidden sx={profileStyles.root}>
      <Skeleton sx={[styles.banner, navbarBleed.banner]} />
      <div sx={profileStyles.container}>
        <div sx={styles.header}>
          <div sx={styles.top}>
            <span sx={styles.avatarFrame}>
              <Skeleton sx={styles.avatar} />
            </span>
            <Skeleton sx={styles.action} />
          </div>
          <div sx={styles.identity}>
            <Skeleton sx={[profileStyles.headerName, styles.name]} text />
            <Skeleton sx={[profileStyles.headerHandle, styles.handle]} text />
            <Skeleton sx={[styles.text, styles.meta]} text />
            <Skeleton sx={[styles.text, styles.stats]} text />
          </div>
        </div>
        <Skeleton sx={styles.tabs} />
      </div>
    </div>
  )
}
