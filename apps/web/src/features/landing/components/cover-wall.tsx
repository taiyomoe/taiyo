import * as stylex from "@stylexjs/stylex"
import { colors, consts, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useQuery } from "@tanstack/react-query"
import { type RefObject, useEffect, useRef, useState } from "react"
import { showcaseMediasQueryOptions } from "@/features/media/api/medias"
import { Cover } from "@/features/media/components/cover"

const ROWS = [
  { id: "a", offset: 0, duration: "90s", reverse: false },
  { id: "b", offset: 5, duration: "110s", reverse: true },
  { id: "c", offset: 10, duration: "80s", reverse: false },
  { id: "d", offset: 3, duration: "120s", reverse: true },
]
const slide = stylex.keyframes({
  from: { transform: "translateX(0)" },
  to: { transform: "translateX(-50%)" },
})
const styles = stylex.create({
  wall: {
    gap: "1.25rem",
    display: "flex",
    flexDirection: "column",
    pointerEvents: "none",
    position: "absolute",
    transform: "translate(-50%, -50%) rotate(-9deg) scale(1.12)",
    left: "50%",
    top: "50%",
  },
  row: {
    gap: "1.25rem",
    animationDuration: "var(--duration)",
    animationIterationCount: "infinite",
    animationName: { default: slide, [consts.reducedMotion]: "none" },
    animationTimingFunction: "linear",
    display: "flex",
    width: "max-content",
  },
  reverse: {
    animationDirection: "reverse",
  },
  cover: {
    borderRadius: radius.lg,
    boxShadow: `0 18px 40px color-mix(in srgb, ${colors.shadow} 55%, transparent)`,
    width: "clamp(8rem, 11vw, 11.5rem)",
  },
})
const prefersReducedData = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
/**
 * Whether the wall is within a screen of the viewport. The covers are full-size images, megabytes
 * for a dimmed backdrop: they are only requested once the visitor gets near them, never during the
 * first load, and not at all when the browser asks to save data.
 */
const useNearViewport = (ref: RefObject<HTMLElement | null>) => {
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current

    if (el === null || prefersReducedData() || typeof IntersectionObserver === "undefined") {
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: "100% 0px" },
    )

    observer.observe(el)

    return () => {
      observer.disconnect()
    }
  }, [ref])

  return near
}

export const CoverWall = () => {
  const ref = useRef<HTMLDivElement>(null)
  const near = useNearViewport(ref)
  const { data: medias = [] } = useQuery(showcaseMediasQueryOptions())

  return (
    <div ref={ref} aria-hidden sx={styles.wall}>
      {(near && medias.length > 0 ? ROWS : []).map((row) => {
        const rotated = [...medias.slice(row.offset), ...medias.slice(0, row.offset)]
        const strip = [...rotated, ...rotated]

        return (
          <div
            key={row.id}
            sx={[styles.row, row.reverse && styles.reverse]}
            style={{ "--duration": row.duration }}
          >
            {strip.map((media, i) => (
              <Cover
                key={`${media.id}-${String(i)}`}
                src={media.coverUrl}
                priority="low"
                sx={styles.cover}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
