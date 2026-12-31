import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { AppShell } from "@/components/shell/app-shell"
import { navbarBleed } from "@/components/shell/navbar-bleed"
import { groupProfileStyles } from "@/features/groups/components/group/profile/group-profile-styles"

// Every block mirrors the box the group's header renders (`group-page-content.tsx`,
// `group-identity.tsx`): each text line is one line-height tall in the identity's own type
// (`Skeleton text`). The page used the user profile's skeleton, whose avatar has a 0.25rem frame
// the emblem doesn't, so from the md breakpoint up the name and everything under it rose by
// 0.5rem when the group arrived.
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
  emblem: {
    borderRadius: radius.full,
    flexShrink: 0,
    position: "relative",
    zIndex: 1,
    height: { default: "5.5rem", [breakpoints.md]: "8rem" },
    marginTop: { default: "-3rem", [breakpoints.md]: "-4.25rem" },
    width: { default: "5.5rem", [breakpoints.md]: "8rem" },
  },
  // The compact follow button, under the actions row's 0.875rem of padding.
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
  // The name's type in `group-identity.tsx`, which keeps its styles to itself: 1.75rem / 2.25rem
  // with a 1.15 line height.
  name: {
    fontSize: { default: "1.75rem", [breakpoints.md]: "2.25rem" },
    lineHeight: 1.15,
    width: "min(18rem, 70%)",
  },
  // The kind, the meta row and the stats are 0.9375rem text on the body's line height.
  text: {
    fontSize: "0.9375rem",
  },
  // The kind tucks under the name by 0.25rem, as it does in the identity.
  kind: {
    marginTop: "-0.25rem",
    width: "min(6rem, 40%)",
  },
  meta: {
    width: "min(16rem, 70%)",
  },
  stats: {
    width: "min(22rem, 85%)",
  },
  // The underline tab list: a tab's height plus the 1px rule under it.
  tabs: {
    height: { default: "calc(2.25rem + 1px)", [breakpoints.sm]: "calc(2rem + 1px)" },
    width: "min(36rem, 100%)",
  },
})

/** The group page's header while the group loads, at the size of the real one. */
export function GroupProfileSkeleton() {
  return (
    <div aria-hidden sx={groupProfileStyles.root}>
      <Skeleton sx={[styles.banner, navbarBleed.banner]} />
      <div sx={groupProfileStyles.container}>
        <div sx={styles.header}>
          <div sx={styles.top}>
            <Skeleton sx={styles.emblem} />
            <Skeleton sx={styles.action} />
          </div>
          <div sx={styles.identity}>
            <Skeleton sx={styles.name} text />
            <Skeleton sx={[styles.text, styles.kind]} text />
            <Skeleton sx={[styles.text, styles.meta]} text />
            <Skeleton sx={[styles.text, styles.stats]} text />
          </div>
        </div>
        <Skeleton sx={styles.tabs} />
      </div>
    </div>
  )
}

export function GroupPageSkeleton() {
  return (
    <AppShell overlayNavbar>
      <GroupProfileSkeleton />
    </AppShell>
  )
}
