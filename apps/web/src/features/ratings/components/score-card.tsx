import * as stylex from "@stylexjs/stylex"
import { config } from "@taiyomoe/config"
import { Button } from "@taiyomoe/ui/components/ui/button"
import {
  breakpoints,
  colors,
  consts,
  font,
  motion,
  radius,
  shadows,
} from "@taiyomoe/ui/styles/tokens.stylex"
import { useQuery } from "@tanstack/react-query"
import { type KeyboardEvent, useEffect, useEffectEvent, useId, useRef, useState } from "react"
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog"
import { useRateMedia } from "@/features/ratings/api/ratings"
import { StarGlyph } from "@/features/ratings/components/star-glyph"
import { SCORES } from "@/features/ratings/lib/ratings"
import { myReviewQueryOptions } from "@/features/reviews/api/reviews"
import { m } from "@/paraglide/messages"

const SAVE_DELAY_MS = 400
const { maxScore } = config.ratings
const styles = stylex.create({
  card: {
    padding: "1rem",
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.625rem",
    backgroundClip: "padding-box",
    backgroundColor: colors.card,
    boxShadow: shadows.raised,
    display: "flex",
    flexDirection: "column",
  },
  header: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    minHeight: { default: "1.75rem", [breakpoints.sm]: "1.5rem" },
  },
  label: {
    color: colors.mutedForeground,
    fontSize: "0.75rem",
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },
  value: {
    gap: "0.25rem",
    alignItems: "center",
    color: colors.foreground,
    display: "inline-flex",
    fontFamily: font.mono,
    fontSize: "0.8125rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
  },
  unrated: {
    color: colors.mutedForeground,
    fontFamily: font.sans,
    fontWeight: 500,
  },
  stars: {
    display: "grid",
    gridAutoColumns: "minmax(0, 1fr)",
    gridAutoFlow: "column",
  },
  star: {
    padding: 0,
    borderRadius: radius.sm,
    borderWidth: 0,
    alignItems: "center",
    aspectRatio: "1",
    backgroundColor: "transparent",
    color: `color-mix(in srgb, ${colors.foreground} 22%, transparent)`,
    cursor: "pointer",
    display: "flex",
    justifyContent: "center",
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    // Rating is often a quick second tap to correct the first; without this two taps close
    // together on a phone zoom the page instead of setting the score.
    touchAction: "manipulation",
    transform: { default: null, ":active": "scale(0.94)" },
    transitionDuration: { default: motion.press, [consts.reducedMotion]: "0s" },
    transitionProperty: "color, transform",
    transitionTimingFunction: motion.easeOut,
  },
  filled: {
    color: colors.warning,
  },
  preview: {
    color: `color-mix(in srgb, ${colors.warning} 60%, transparent)`,
  },
  icon: {
    height: "78%",
    width: "78%",
  },
  clear: {
    marginInlineEnd: "-0.5rem",
  },
  placeholder: {
    cursor: "default",
  },
})

/** The viewer's score: a star per point, saved a moment after the last change. */
export function ScoreCard({ mediaId, score }: { mediaId: string; score: number | null }) {
  const labelId = useId()
  const rate = useRateMedia(mediaId)
  const review = useQuery({ ...myReviewQueryOptions(mediaId), enabled: score !== null })
  const [confirmingClear, setConfirmingClear] = useState(false)
  const [draft, setDraft] = useState<number | null | undefined>(undefined)
  const [hovered, setHovered] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<{ value: number | null } | undefined>(undefined)
  const stars = useRef<Array<HTMLButtonElement | null>>([])
  const selected = draft === undefined ? score : draft
  const flush = () => {
    clearTimeout(timer.current)

    const next = pending.current

    pending.current = undefined

    if (next !== undefined) {
      rate.mutate({ score: next.value })
      setDraft(undefined)
    }
  }
  const choose = (value: number | null) => {
    clearTimeout(timer.current)
    setDraft(value)
    pending.current = value === score ? undefined : { value }

    if (pending.current === undefined) {
      setDraft(undefined)

      return
    }

    timer.current = setTimeout(flush, SAVE_DELAY_MS)
  }
  const flushOnUnmount = useEffectEvent(flush)

  useEffect(
    () => () => {
      flushOnUnmount()
    },
    [],
  )

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, value: number) => {
    const moves: Record<string, number> = {
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      Home: 1,
      End: maxScore,
    }
    const target = moves[event.key]

    if (target === undefined) {
      return
    }

    event.preventDefault()

    const next = Math.min(Math.max(target, 1), maxScore)

    choose(next)
    stars.current[next - 1]?.focus()
  }
  const shown = hovered ?? selected ?? 0

  return (
    <section aria-labelledby={labelId} sx={styles.card}>
      <div sx={styles.header}>
        <span id={labelId} sx={styles.label}>
          {m.rating_your_score()}
        </span>
        {selected === null ? (
          <span sx={[styles.value, styles.unrated]}>{m.rating_not_rated()}</span>
        ) : (
          <span sx={styles.value}>
            {m.rating_score_of({ score: selected, max: maxScore })}
            <Button
              aria-label={m.rating_clear()}
              onClick={() => {
                if (review.data === undefined || review.data === null) {
                  choose(null)
                  stars.current[0]?.focus()
                } else {
                  setConfirmingClear(true)
                }
              }}
              size="xs"
              sx={styles.clear}
              variant="ghost"
            >
              {m.rating_clear_short()}
            </Button>
          </span>
        )}
      </div>
      <div
        aria-labelledby={labelId}
        onPointerLeave={() => {
          setHovered(null)
        }}
        role="radiogroup"
        sx={styles.stars}
      >
        {SCORES.map((value) => (
          <button
            key={value}
            ref={(element) => {
              stars.current[value - 1] = element
            }}
            aria-checked={selected === value}
            aria-label={m.rating_score_option({ score: value, max: maxScore })}
            onClick={() => {
              choose(value)
            }}
            onKeyDown={(event) => {
              onKeyDown(event, value)
            }}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                setHovered(value)
              }
            }}
            role="radio"
            sx={[
              styles.star,
              value <= shown && (hovered === null ? styles.filled : styles.preview),
            ]}
            tabIndex={value === (selected ?? 1) ? 0 : -1}
            type="button"
          >
            <StarGlyph sx={styles.icon} />
          </button>
        ))}
      </div>
      <ConfirmDialog
        confirmation={
          confirmingClear
            ? {
                title: m.rating_clear_review_title(),
                description: m.rating_clear_review_description(),
                confirmLabel: m.rating_clear_review_confirm(),
                destructive: true,
                run: () => {
                  clearTimeout(timer.current)
                  pending.current = undefined
                  setDraft(undefined)

                  return rate.mutateAsync({ score: null, withReview: true }).then(() => {
                    stars.current[0]?.focus()
                  })
                },
              }
            : null
        }
        error={null}
        onClose={() => {
          setConfirmingClear(false)
        }}
        pending={rate.isPending}
      />
    </section>
  )
}

/** Holds the score card's place, star for star, while the viewer's score loads. */
export function ScoreCardSkeleton() {
  return (
    <div aria-hidden sx={styles.card}>
      <div sx={styles.header}>
        <span sx={styles.label}>{m.rating_your_score()}</span>
      </div>
      <div sx={styles.stars}>
        {SCORES.map((value) => (
          <span key={value} sx={[styles.star, styles.placeholder]}>
            <StarGlyph sx={styles.icon} />
          </span>
        ))}
      </div>
    </div>
  )
}
