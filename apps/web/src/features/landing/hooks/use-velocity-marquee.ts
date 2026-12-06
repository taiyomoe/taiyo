import { type RefObject, useEffect } from "react"

export const useVelocityMarquee = (
  trackRef: RefObject<HTMLElement | null>,
  { speed, boost = 1 }: { speed: number; boost?: number },
) => {
  useEffect(() => {
    const track = trackRef.current

    if (track === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined
    }

    let frame = 0
    let last = performance.now()
    let lastScroll = window.scrollY
    let velocity = 0
    let direction = 1
    let x = 0
    // Measured when the track resizes (the display font swapping in, a new viewport width), not
    // read on every frame.
    let half = track.scrollWidth / 2
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      const scroll = window.scrollY
      const instant = dt > 0 ? (scroll - lastScroll) / dt : 0

      last = now
      lastScroll = scroll
      velocity += (instant - velocity) * 0.12

      if (Math.abs(velocity) > 20) {
        direction = velocity > 0 ? 1 : -1
      }

      x -= speed * direction * (1 + Math.min(6, (Math.abs(velocity) / 500) * boost)) * dt

      if (half > 0) {
        x = ((x % half) - half) % half
      }

      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`
      frame = requestAnimationFrame(tick)
    }
    const start = () => {
      if (frame !== 0) {
        return
      }

      // Picks up from where the row stopped, without a jump for the time it spent off screen.
      last = performance.now()
      lastScroll = window.scrollY
      velocity = 0
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const resizeObserver = new ResizeObserver(() => {
      half = track.scrollWidth / 2
    })
    // The loop runs on the main thread: off screen it would spend every frame of the rest of the
    // page moving a row nobody sees.
    const intersectionObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        start()
      } else {
        stop()
      }
    })

    resizeObserver.observe(track)
    intersectionObserver.observe(track)

    return () => {
      stop()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
    }
  }, [trackRef, speed, boost])
}
