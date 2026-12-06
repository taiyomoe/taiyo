import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, font, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { PointsAmount } from "@/features/shop/components/points-amount"
import { currency } from "@/features/shop/lib/shop.stylex"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  header: {
    gap: "1.25rem",
    alignItems: { default: "flex-start", [breakpoints.md]: "flex-end" },
    display: "flex",
    flexDirection: { default: "column", [breakpoints.md]: "row" },
    // With the sidebar open on a tablet the row is narrower than the text and the balance
    // together, so the balance drops under the text instead of running off the page.
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  text: {
    gap: "0.5rem",
    display: "flex",
    flexBasis: { default: "auto", [breakpoints.md]: "20rem" },
    flexDirection: "column",
    flexGrow: 1,
    maxWidth: "40rem",
  },
  heading: {
    margin: 0,
    color: colors.foreground,
    fontFamily: sceneFont.display,
    fontSize: { default: "1.75rem", [breakpoints.md]: "2.25rem" },
    fontWeight: font.weightBold,
    letterSpacing: "-0.02em",
  },
  description: {
    margin: 0,
    color: colors.mutedForeground,
    fontSize: "0.9375rem",
    lineHeight: 1.5,
  },
  balance: {
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.25rem",
    paddingBlock: "0.75rem",
    paddingInline: "1.125rem",
    backgroundColor: colors.card,
    backgroundImage: `radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, ${currency.points} 14%, transparent), transparent 60%)`,
    boxShadow: shadows.raised,
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    maxWidth: "100%",
  },
  label: {
    color: colors.mutedForeground,
    fontSize: "0.75rem",
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  points: {
    fontSize: "1.5rem",
  },
  pending: {
    position: "relative",
  },
  placeholder: {
    visibility: "hidden",
  },
  pendingBar: {
    inset: 0,
    borderRadius: radius.sm,
    position: "absolute",
  },
  hint: {
    color: colors.mutedForeground,
    fontSize: "0.75rem",
  },
})

/**
 * The page header. While the shop loads the balance is `null`: a hidden amount of a typical width
 * holds the real line box under the skeleton bar, so the header is as tall before the data arrives
 * as after it, and the stage below doesn't move.
 */
export function ShopHeader({ balance }: { balance: number | null }) {
  return (
    <header sx={styles.header}>
      <div sx={styles.text}>
        <h1 sx={styles.heading}>{m.shop_title()}</h1>
        <p sx={styles.description}>{m.shop_description()}</p>
      </div>
      <div aria-live="polite" sx={styles.balance}>
        <span sx={styles.label}>{m.shop_balance_label()}</span>
        {balance === null ? (
          <span sx={styles.pending}>
            <PointsAmount points={10_000} size={22} sx={[styles.points, styles.placeholder]} />
            <Skeleton sx={styles.pendingBar} />
          </span>
        ) : (
          <PointsAmount points={balance} size={22} sx={styles.points} />
        )}
        <span sx={styles.hint}>{m.shop_earn_hint({ pages: 20 })}</span>
      </div>
    </header>
  )
}
