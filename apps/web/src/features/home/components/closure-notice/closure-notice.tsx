import { useClosureNotice } from "@/features/home/hooks/use-closure-notice"
import { createLazyComponent } from "@/lib/lazy-component"

// Someone who closed it never downloads the card or its scene.
const ClosureCard = createLazyComponent(
  async () => (await import("@/features/home/components/closure-notice/closure-card")).ClosureCard,
)

/** Announces that the site shuts down on 1 January 2027 at 20:00 UTC. */
export function ClosureNotice() {
  const { visible, dismiss } = useClosureNotice()

  return visible ? <ClosureCard onDismissed={dismiss} /> : null
}
