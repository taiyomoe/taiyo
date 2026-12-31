import * as stylex from "@stylexjs/stylex"
import { colors, font } from "@taiyomoe/ui/styles/tokens.stylex"

const AVATAR_SIZE = "4.25rem"

export const hoverCardStyles = stylex.create({
  banner: {
    overflow: "hidden",
    backgroundColor: colors.muted,
    position: "relative",
    height: "6rem",
    width: "100%",
  },
  body: {
    gap: "0.625rem",
    paddingInline: "1rem",
    display: "flex",
    flexDirection: "column",
    paddingBottom: "1rem",
  },
  avatarRow: {
    gap: "0.75rem",
    alignItems: "flex-end",
    display: "flex",
    justifyContent: "space-between",
    position: "relative",
    marginTop: `calc(${AVATAR_SIZE} / -2)`,
  },
  avatar: {
    borderColor: colors.popover,
    borderStyle: "solid",
    borderWidth: 3,
    flexShrink: 0,
    height: AVATAR_SIZE,
    width: AVATAR_SIZE,
  },
  // The text styles the skeleton shares, so its lines are the height of the ones that replace them.
  name: {
    fontSize: "1.0625rem",
    fontWeight: font.weightBold,
    lineHeight: 1.3,
    overflowWrap: "anywhere",
  },
  handle: {
    color: colors.mutedForeground,
    fontSize: "0.8125rem",
    overflowWrap: "anywhere",
  },
})
