import * as stylex from "@stylexjs/stylex"
import { consts } from "@taiyomoe/ui/styles/tokens.stylex"
import { type ReactNode, useLayoutEffect, useRef, useState } from "react"

const styles = stylex.create({
  reveal: {
    transitionDuration: { default: "700ms", [consts.reducedMotion]: "0s" },
    transitionProperty: "opacity, transform",
    transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  // Hiding is instant: only the entrance animates.
  waiting: {
    opacity: 0,
    transform: { default: "translateY(28px)", [consts.reducedMotion]: "none" },
    transitionDuration: "0s",
  },
})

/**
 * Fades its children in when they scroll into view. The server renders them visible, and only a
 * block still below the fold once the page is interactive is hidden to wait for its entrance: on a
 * slow connection the content is readable long before the script arrives, and nothing that is
 * already on screen blinks out.
 */
export const Reveal = ({ children, delay = 0 }: { children: ReactNode; delay?: number }) => {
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
    <div
      ref={ref}
      className={revealProps.className}
      style={{ ...revealProps.style, transitionDelay: waiting ? undefined : `${delay}ms` }}
    >
      {children}
    </div>
  )
}
