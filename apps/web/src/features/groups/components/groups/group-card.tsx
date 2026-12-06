import * as stylex from "@stylexjs/stylex"
import { colors, consts, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { Pill } from "@/components/badges/pill"
import { GroupAvatar } from "@/features/groups/components/group-avatar"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  card: {
    padding: "0.875rem",
    borderColor: colors.border,
    borderRadius: `calc(${radius.md} + 0.875rem + 1px)`,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.875rem",
    textDecoration: "none",
    alignItems: "center",
    backgroundColor: {
      default: colors.card,
      ":hover": `color-mix(in srgb, ${colors.foreground} 4%, ${colors.card})`,
    },
    color: "inherit",
    display: "flex",
    // The card answers the press before the group page opens. Under reduced motion the hover
    // tint alone answers it.
    transform: {
      default: null,
      ":active": { default: "scale(0.98)", [consts.reducedMotion]: null },
    },
    transitionDuration: `${motion.hover}, ${motion.press}`,
    transitionProperty: "background-color, transform",
    transitionTimingFunction: `ease, ${motion.easeOut}`,
    minWidth: 0,
  },
  // A zero basis gives the name only the room the "Owned" pill leaves, so a long name truncates
  // instead of squeezing the pill down to "Own…".
  name: {
    overflow: "hidden",
    flexBasis: "0%",
    flexGrow: 1,
    fontWeight: 600,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    minWidth: 0,
  },
})

export function GroupCard({ group }: { group: { id: string; name: string; owned: boolean } }) {
  return (
    <Link params={{ groupId: group.id }} {...stylex.props(styles.card)} to="/groups/$groupId">
      <GroupAvatar id={group.id} name={group.name} />
      <span sx={styles.name} title={group.name}>
        {group.name}
      </span>
      {group.owned ? <Pill variant="success">{m.group_owned()}</Pill> : null}
    </Link>
  )
}
