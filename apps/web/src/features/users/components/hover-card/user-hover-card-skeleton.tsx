import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { hoverCardStyles } from "@/features/users/components/hover-card/user-hover-card-styles"

// The card is positioned against the name it previews, so a placeholder shorter than the card
// makes the popup grow when the profile arrives, and flip sides when it no longer fits. Each block
// here takes the box of what it stands for in `user-hover-card.tsx`: text lines are set in the
// card's own text styles, inside the popup's fixed 1.25rem line.
const styles = stylex.create({
  banner: {
    borderRadius: 0,
  },
  avatar: {
    borderColor: colors.popover,
    borderRadius: radius.full,
    borderStyle: "solid",
    borderWidth: 3,
  },
  identity: {
    gap: "0.125rem",
    display: "flex",
    flexDirection: "column",
  },
  name: {
    width: "55%",
  },
  handle: {
    width: "35%",
  },
  pill: {
    borderRadius: radius.full,
    height: "1.25rem",
    width: "7.5rem",
  },
  counts: {
    width: "80%",
  },
  joined: {
    width: "45%",
  },
})

export function UserHoverCardSkeleton() {
  return (
    <div aria-busy>
      <Skeleton sx={[hoverCardStyles.banner, styles.banner]} />
      <div sx={hoverCardStyles.body}>
        <div sx={hoverCardStyles.avatarRow}>
          <Skeleton sx={[hoverCardStyles.avatar, styles.avatar]} />
        </div>
        <div sx={styles.identity}>
          <Skeleton sx={[hoverCardStyles.name, styles.name]} text />
          <Skeleton sx={[hoverCardStyles.handle, styles.handle]} text />
        </div>
        <Skeleton sx={styles.pill} />
        <Skeleton sx={[hoverCardStyles.handle, styles.counts]} text />
        <Skeleton sx={[hoverCardStyles.handle, styles.joined]} text />
      </div>
    </div>
  )
}
