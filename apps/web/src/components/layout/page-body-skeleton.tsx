import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { a11y } from "@taiyomoe/ui/styles/recipes"
import { radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { range } from "remeda"
import { DashboardPage } from "@/components/layout/dashboard-page"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  body: {
    gap: "1.5rem",
    display: "flex",
    flexDirection: "column",
  },
  block: {
    borderRadius: radius.xxl,
  },
  // The eyebrow and the title are text lines (`Skeleton text`) that take their type from the
  // `DashboardPage` slot they sit in, so each is one line of that type tall. Sized to the font
  // alone, the header grew by a few pixels when the page loaded.
  eyebrow: {
    width: "12rem",
  },
  title: {
    width: "min(20rem, 80%)",
  },
})

export function PageTitleSkeleton() {
  return <Skeleton aria-hidden sx={styles.title} text />
}

export function PageEyebrowSkeleton() {
  return <Skeleton aria-hidden sx={styles.eyebrow} text />
}

export function PageBodySkeleton({ blocks }: { blocks: string[] }) {
  return (
    <div aria-hidden sx={styles.body}>
      {range(0, blocks.length).map((slot) => (
        <Skeleton key={slot} style={{ height: blocks[slot] }} sx={styles.block} />
      ))}
    </div>
  )
}

/**
 * A page that is still loading, for a route with no skeleton of its own: a title line and one
 * block, in the frame most pages sit in (`DashboardPage`). The title names the state for screen
 * readers, since the placeholders themselves are hidden from them.
 */
export function PageSkeleton() {
  return (
    <DashboardPage
      title={
        <>
          <span sx={a11y.srOnly}>{m.loading()}</span>
          <PageTitleSkeleton />
        </>
      }
    >
      <PageBodySkeleton blocks={["24rem"]} />
    </DashboardPage>
  )
}
