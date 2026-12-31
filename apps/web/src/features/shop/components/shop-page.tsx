import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Suspense } from "react"
import { pageFrame } from "@/components/layout/page-frame"
import { AppShell } from "@/components/shell/app-shell"
import { ShopContent, ShopContentSkeleton } from "@/features/shop/components/shop-content"
import { useSession } from "@/lib/session"

const styles = stylex.create({
  page: {
    paddingBlock: "2rem",
  },
})

export function ShopPage() {
  const session = useSession()
  const { user } = session
  const username = user.username ?? user.name
  const viewer = {
    id: user.id,
    displayUsername: user.displayUsername ?? username,
    image: user.image ?? null,
  }

  return (
    <ShopPageFrame>
      <Suspense fallback={<ShopContentSkeleton />}>
        <ShopContent username={username} viewer={viewer} />
      </Suspense>
    </ShopPageFrame>
  )
}

/** The route's pending state: the page's frame around its own skeleton, so the shop fills in. */
export function ShopPagePending() {
  return (
    <ShopPageFrame>
      <ShopContentSkeleton />
    </ShopPageFrame>
  )
}

function ShopPageFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <div sx={[pageFrame.frame, styles.page]}>{children}</div>
    </AppShell>
  )
}
