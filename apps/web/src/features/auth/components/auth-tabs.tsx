import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { consts, font, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { m } from "@/paraglide/messages"

const TABS = [
  { type: "sign-up", label: m.auth_sign_up, to: "/auth/sign-up" },
  { type: "sign-in", label: m.auth_sign_in, to: "/auth/sign-in" },
] as const
const styles = stylex.create({
  tabs: {
    padding: "0.25rem",
    borderColor: `color-mix(in srgb, ${scene.paper} 8%, transparent)`,
    borderRadius: radius.full,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.25rem",
    backgroundColor: `color-mix(in srgb, ${scene.paper} 6%, transparent)`,
    display: "inline-flex",
  },
  tab: {
    borderRadius: radius.full,
    borderStyle: "none",
    paddingBlock: "0.5rem",
    paddingInline: "1.25rem",
    backgroundColor: "transparent",
    color: {
      default: `color-mix(in srgb, ${scene.paper} 70%, transparent)`,
      // A tap fires a hover that sticks until the next tap elsewhere.
      ":hover": { default: null, [consts.hover]: scene.paper },
    },
    cursor: "pointer",
    fontFamily: font.sans,
    fontSize: "0.875rem",
    fontWeight: 700,
    textDecorationLine: "none",
    // Pressed, the tab gives under the finger before the other form replaces this one.
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: `${motion.hover}, ${motion.hover}, ${motion.press}`,
    transitionProperty: "background-color, color, transform",
    transitionTimingFunction: `ease, ease, ${motion.easeOut}`,
    // A long press on a control selects its label on iOS.
    userSelect: "none",
  },
  // Applied after `tab` rather than through a `[data-active]` condition:
  // a later argument to stylex.props() always wins, whereas an attribute
  // condition and the `:hover` above could resolve either way.
  tabActive: {
    backgroundColor: scene.paper,
    color: scene.nightRaised,
  },
})

export const AuthTabs = ({ type }: { type: "sign-in" | "sign-up" }) => (
  <div sx={styles.tabs}>
    {TABS.map((tab) => (
      <Link
        key={tab.type}
        to={tab.to}
        data-active={tab.type === type}
        {...stylex.props(styles.tab, tab.type === type && styles.tabActive)}
      >
        {tab.label()}
      </Link>
    ))}
  </div>
)
