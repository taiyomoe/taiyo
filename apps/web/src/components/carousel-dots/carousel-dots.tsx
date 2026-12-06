import type { Sx } from "@taiyomoe/ui/styles/sx"
import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, colors, consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { ProgressFill } from "@/components/carousel-dots/progress-fill"

const styles = stylex.create({
  dots: {
    gap: "0.125rem",
    alignItems: "center",
    display: "flex",
  },
  dot: {
    borderStyle: "none",
    paddingBlock: "0.5rem",
    // At least 24px wide under a finger; a mouse keeps the tighter row.
    paddingInline: {
      default: "0.1875rem",
      [breakpoints.md]: "0.25rem",
      [consts.pointerCoarse]: "0.5rem",
    },
    backgroundColor: "transparent",
    cursor: "pointer",
    display: "flex",
    outlineStyle: "none",
    transform: { default: null, ":active": "scale(0.95)" },
    transitionDuration: motion.press,
    transitionProperty: "transform",
    transitionTimingFunction: motion.easeOut,
  },
  // Hover lightens the pill under a mouse only: a tap would leave it lit until the next tap.
  pill: {
    borderRadius: "9999px",
    overflow: "hidden",
    backgroundColor: {
      default: `color-mix(in srgb, ${colors.foreground} 32%, transparent)`,
      [consts.hover]: {
        default: `color-mix(in srgb, ${colors.foreground} 32%, transparent)`,
        ":is(:hover > *)": `color-mix(in srgb, ${colors.foreground} 56%, transparent)`,
      },
    },
    outlineColor: colors.ring,
    outlineOffset: 3,
    outlineStyle: {
      default: "none",
      ":is(:focus-visible > *)": "solid",
    },
    outlineWidth: 2,
    transform: "translateZ(0)",
    // The pill morphs while it stays on screen, so it moves on the in-out curve, inside the UI
    // budget. It animates `width` on purpose: the row reflowing around the wider pill is the
    // point, a scale would squash its round ends, and there are only a few tiny boxes to lay out.
    transitionDuration: {
      default: `${motion.slide}, ${motion.hover}`,
      [consts.reducedMotion]: `0s, ${motion.hover}`,
    },
    transitionProperty: "width, background-color",
    transitionTimingFunction: `${motion.easeInOut}, ease`,
    height: "0.5rem",
    width: "0.5rem",
  },
  pillSun: {
    backgroundColor: {
      default: `color-mix(in srgb, ${scene.paper} 22%, transparent)`,
      [consts.hover]: {
        default: `color-mix(in srgb, ${scene.paper} 22%, transparent)`,
        ":is(:hover > *)": `color-mix(in srgb, ${scene.paper} 42%, transparent)`,
      },
    },
    outlineColor: scene.gold,
  },
  pillActive: {
    width: "2rem",
  },
})

/**
 * Pills for a carousel: the current one widens and fills up while autoplay
 * runs, and `onComplete` fires when it is full. `sun` paints them in the
 * brand-scene colours for the night backdrops.
 */
export function CarouselDots({
  items,
  selected,
  onSelect,
  onComplete,
  autoplay,
  paused,
  reducedMotion,
  variant = "default",
  sx,
}: {
  items: Array<{ key: string; label: string }>
  selected: number
  onSelect: (index: number) => void
  onComplete: () => void
  autoplay: boolean
  paused: boolean
  reducedMotion: boolean
  variant?: "default" | "sun"
  sx?: Sx
}) {
  const sun = variant === "sun"

  return (
    <div sx={[styles.dots, sx]}>
      {items.map((item, index) => {
        const active = index === selected

        return (
          <button
            key={item.key}
            aria-current={active}
            aria-label={item.label}
            onClick={() => {
              onSelect(index)
            }}
            sx={styles.dot}
            type="button"
          >
            <span sx={[styles.pill, sun && styles.pillSun, active && styles.pillActive]}>
              {active ? (
                <ProgressFill
                  complete={reducedMotion}
                  onComplete={onComplete}
                  paused={paused}
                  running={autoplay}
                  sun={sun}
                />
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
