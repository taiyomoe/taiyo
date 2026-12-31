import type { Sx } from "@taiyomoe/ui/styles/sx"
import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { isAvatarBorder } from "@taiyomoe/db/cosmetics"
import { BORDER_ART } from "@/components/avatar-border/border-art"
import { VIEW_BOX } from "@/components/avatar-border/geometry"

const styles = stylex.create({
  root: {
    borderRadius: "50%",
    display: "inline-flex",
    flexShrink: 0,
    isolation: "isolate",
    position: "relative",
  },
  // Every looping animation in the art reads this (see `border-motion.ts`). A border scrolled out
  // of view, or inside a hidden popup, holds its frame instead of repainting a dash or a glow
  // nobody sees, many times over in a long list of avatars.
  art: {
    "--avatar-border-play": { default: "running", ":is([data-offscreen])": "paused" },
    overflow: "visible",
    pointerEvents: "none",
    position: "absolute",
    zIndex: 1,
    height: "136%",
    left: "-18%",
    top: "-18%",
    width: "136%",
  },
})
/**
 * One observer for every border on the page, rather than one per avatar: it flags the art that
 * is out of view with `data-offscreen`, straight on the element, so scrolling a list re-renders
 * nothing. The margin resumes a border just before it scrolls in.
 */
let observer: IntersectionObserver | undefined

function watchVisibility(node: SVGSVGElement) {
  if (typeof IntersectionObserver === "undefined") {
    return undefined
  }

  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-offscreen", !entry.isIntersecting)
      }
    },
    { rootMargin: "64px" },
  )
  observer.observe(node)

  return () => {
    observer?.unobserve(node)
  }
}

function AvatarBorderArt({ border, sx }: { border: string | null | undefined; sx?: Sx }) {
  if (!isAvatarBorder(border)) {
    return null
  }

  const Art = BORDER_ART[border]

  return (
    <svg
      ref={watchVisibility}
      aria-hidden
      data-avatar-border={border}
      sx={[styles.art, sx]}
      viewBox={VIEW_BOX}
    >
      <Art />
    </svg>
  )
}

export function AvatarBorder({
  border,
  children,
  sx,
}: {
  border: string | null | undefined
  children: ReactNode
  sx?: Sx
}) {
  if (!isAvatarBorder(border)) {
    return children
  }

  return (
    <span sx={[styles.root, sx]}>
      {children}
      <AvatarBorderArt border={border} />
    </span>
  )
}
