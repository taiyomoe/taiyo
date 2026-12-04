import * as stylex from "@stylexjs/stylex"
import { EyeOff } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { colors, consts, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useId, useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  text: {
    margin: 0,
    outline: "none",
    color: colors.foreground,
    fontSize: "0.9375rem",
    lineHeight: 1.6,
    overflowWrap: "anywhere",
    transitionDuration: { default: motion.enterLarge, [consts.reducedMotion]: "0s" },
    transitionProperty: "filter, opacity",
    transitionTimingFunction: motion.easeOut,
    whiteSpace: "pre-line",
  },
  hidden: {
    filter: "blur(7px)",
    opacity: 0.6,
    userSelect: "none",
  },
  frame: {
    position: "relative",
  },
  covered: {
    minHeight: "3.5rem",
  },
  clamped: {
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 8,
    display: "-webkit-box",
  },
  toggle: {
    alignSelf: "flex-start",
    marginInlineStart: "-0.5rem",
  },
  spoiler: {
    inset: 0,
    padding: "0.75rem",
    borderRadius: radius.lg,
    alignItems: "center",
    color: colors.foreground,
    columnGap: "0.75rem",
    display: "flex",
    flexWrap: "wrap",
    fontSize: "0.875rem",
    fontWeight: 500,
    justifyContent: "center",
    position: "absolute",
    rowGap: "0.5rem",
  },
  spoilerLabel: {
    gap: "0.5rem",
    alignItems: "center",
    display: "inline-flex",
  },
  root: {
    gap: "0.25rem",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
})

/** The text of a review: blurred under a warning when it reveals the story, folded when long. */
export function ReviewBody({
  body,
  containsSpoilers,
}: {
  body: string
  containsSpoilers: boolean
}) {
  const id = useId()
  const root = useRef<HTMLDivElement | null>(null)
  const text = useRef<HTMLParagraphElement | null>(null)
  const [revealed, setRevealed] = useState(!containsSpoilers)
  const [expanded, setExpanded] = useState(false)
  const [overflowing, setOverflowing] = useState(false)

  useLayoutEffect(() => {
    const element = text.current

    if (element === null || expanded) {
      return undefined
    }

    const measure = () => {
      setOverflowing(element.scrollHeight > element.clientHeight + 1)
    }
    const observer = new ResizeObserver(measure)

    measure()
    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [body, expanded, revealed])

  return (
    <div ref={root} sx={styles.root}>
      <div sx={[styles.frame, !revealed && styles.covered]}>
        <p
          ref={text}
          aria-hidden={revealed ? undefined : true}
          dir="auto"
          id={id}
          inert={!revealed}
          sx={[styles.text, !expanded && styles.clamped, !revealed && styles.hidden]}
          tabIndex={-1}
        >
          {body}
        </p>
        {revealed ? null : (
          <div sx={styles.spoiler}>
            <span sx={styles.spoilerLabel}>
              <EyeOff aria-hidden size={16} />
              {m.reviews_spoiler_warning()}
            </span>
            <Button
              onClick={() => {
                flushSync(() => {
                  setRevealed(true)
                })
                text.current?.focus({ preventScroll: true })
              }}
              size="sm"
              variant="outline"
            >
              {m.reviews_spoiler_reveal()}
            </Button>
          </div>
        )}
      </div>
      {revealed && (overflowing || expanded) ? (
        <Button
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => {
            setExpanded(!expanded)

            if (expanded) {
              requestAnimationFrame(() => {
                root.current?.scrollIntoView({ block: "nearest" })
              })
            }
          }}
          size="sm"
          sx={styles.toggle}
          variant="ghost"
        >
          {expanded ? m.reviews_show_less() : m.reviews_show_more()}
        </Button>
      ) : null}
    </div>
  )
}
