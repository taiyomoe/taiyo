import * as stylex from "@stylexjs/stylex"
import { consts, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { type ReactNode, useLayoutEffect, useRef, useState } from "react"

const styles = stylex.create({
  // A marketing entrance, seen once per section and visit, so it may run past the 300ms UI budget,
  // but stays near the 0.5 to 0.6s at which a wave of sections still reads as one gesture. With
  // reduced motion the block only fades: the opacity says something arrived, the travel is gone.
  reveal: {
    transitionDuration: { default: "600ms", [consts.reducedMotion]: "300ms" },
    transitionProperty: { default: "opacity, transform", [consts.reducedMotion]: "opacity" },
    transitionTimingFunction: motion.easeOut,
  },
  // Hiding is instant: only the entrance animates.
  waiting: {
    opacity: 0,
    transform: { default: "translateY(20px)", [consts.reducedMotion]: "none" },
    transitionDuration: "0s",
  },
})

/**
 * Fades its children in when they scroll into view. The server renders them visible, and only a
 * block still below the fold once the page is interactive is hidden to wait for its entrance: on a
 * slow connection the content is readable long before the script arrives, and nothing that is
 * already on screen blinks out.
 *
 * It takes no delay: each block is observed on its own and enters as it is scrolled to, so a delay
 * by position would hold back a block that arrives alone, long after the ones before it.
 */
export const Reveal = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null)
  const [waiting, setWaiting] = useState(false)
  const revealProps = stylex.props(styles.reveal, waiting && styles.waiting)

  useLayoutEffect(() => {
    const el = ref.current

    if (!el || typeof IntersectionObserver === "undefined") {
      return undefined
    }

    if (el.getBoundingClientRect().top < window.innerHeight) {
      return undefined
    }

    setWaiting(true)

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setWaiting(false)
          observer.disconnect()
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" },
    )

    observer.observe(el)

    return () => {
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={ref} {...revealProps}>
      {children}
    </div>
  )
}
