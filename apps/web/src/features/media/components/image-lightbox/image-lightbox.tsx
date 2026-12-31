import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { ChevronLeft, ChevronRight } from "@taiyomoe/ui/components/icons"
import {
  Dialog,
  DialogBackdrop,
  DialogPortal,
  DialogPrimitive,
} from "@taiyomoe/ui/components/ui/dialog"
import { breakpoints, media, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { HotkeysProvider, useHotkeys } from "@tanstack/react-hotkeys"
import { useEffect, useId, useRef, useState } from "react"
import { LightboxBar } from "@/features/media/components/image-lightbox/lightbox-bar"
import { LightboxImage } from "@/features/media/components/image-lightbox/lightbox-image"
import { OverlayButton } from "@/features/media/components/image-lightbox/overlay-button"
import { useHeldValue } from "@/hooks/use-held-value"
import { m } from "@/paraglide/messages"

export type LightboxItem = {
  id: string
  url: string
  title: string
  detail?: ReactNode
  fileName: string
}

const SWIPE_DISTANCE = 48
// A flick commits even when it is short: px/ms at the moment the finger lifts.
const SWIPE_VELOCITY = 0.11
// How far a finger travels before the stage decides whether it is a horizontal swipe or a
// vertical pan it should leave alone.
const SWIPE_SLOP = 8

type Swipe = {
  pointerId: number
  x: number
  y: number
  lastX: number
  lastTime: number
  velocity: number
  tracking: boolean
}

const styles = stylex.create({
  // Translucent, so the page stays faintly visible behind the image.
  backdrop: {
    backdropFilter: "blur(4px)",
    backgroundColor: media.scrim,
  },
  // The bar and the arrows keep clear of a notch, the status bar and the home indicator.
  popup: {
    inset: 0,
    display: "grid",
    gridTemplateRows: "auto minmax(0, 1fr)",
    opacity: { "[data-ending-style]": 0, "[data-starting-style]": 0, default: 1 },
    outlineStyle: "none",
    position: "fixed",
    transitionDuration: { "[data-ending-style]": motion.exitLarge, default: motion.enterLarge },
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeOut,
    zIndex: 50,
    paddingLeft: "env(safe-area-inset-left, 0px)",
    paddingRight: "env(safe-area-inset-right, 0px)",
    paddingTop: "env(safe-area-inset-top, 0px)",
  },
  title: {
    margin: "-1px",
    padding: 0,
    borderWidth: 0,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    position: "absolute",
    whiteSpace: "nowrap",
    height: 1,
    width: 1,
  },
  // Horizontal moves belong to the swipe; the browser keeps vertical panning only. Allowing
  // pinch-zoom here would strand a zoomed visitor, who could not pan sideways again.
  stage: {
    paddingInline: { default: "0.75rem", [breakpoints.sm]: "5.5rem" },
    position: "relative",
    touchAction: "pan-y",
    minHeight: 0,
    paddingBottom: { default: "5rem", [breakpoints.sm]: "2rem" },
  },
  track: {
    height: "100%",
    width: "100%",
  },
  // Only while the image settles back after a swipe that did not go far enough. While the
  // finger is down the image follows it with no transition at all.
  settling: {
    transitionDuration: motion.enter,
    transitionProperty: "transform",
    transitionTimingFunction: motion.easeOut,
  },
  nav: {
    position: "absolute",
    transform: {
      default: null,
      ":active": "scale(0.94)",
      [breakpoints.sm]: { default: "translateY(-50%)", ":active": "translateY(-50%) scale(0.94)" },
    },
    zIndex: 1,
    bottom: { default: "max(1rem, env(safe-area-inset-bottom, 0px))", [breakpoints.sm]: "auto" },
    top: { default: "auto", [breakpoints.sm]: "50%" },
  },
  prev: {
    left: {
      default: "calc(50% - 3.5rem)",
      [breakpoints.sm]: "max(1.5rem, env(safe-area-inset-left, 0px))",
    },
  },
  next: {
    right: {
      default: "calc(50% - 3.5rem)",
      [breakpoints.sm]: "max(1.5rem, env(safe-area-inset-right, 0px))",
    },
  },
})
// StyleX compiles one class per property; the swipe toggles them on the track by hand so the
// finger never waits on a React render.
const SETTLING_CLASSES = (stylex.props(styles.settling).className ?? "").split(" ").filter(Boolean)

export function ImageLightbox({
  items,
  index,
  onIndexChange,
  onClose,
}: {
  items: readonly LightboxItem[]
  index: number | null
  onIndexChange: (index: number) => void
  onClose: () => void
}) {
  const [shownIndex] = useHeldValue(index)
  const item = shownIndex === null ? undefined : items[shownIndex]
  const count = items.length
  const swipe = useRef<Swipe | null>(null)
  const track = useRef<HTMLDivElement | null>(null)
  const swiped = useRef(false)
  const popup = useRef<HTMLDivElement>(null)
  const [popupElement, setPopupElement] = useState<HTMLDivElement | null>(null)
  const scope = `lightbox-${useId()}`
  const step = (delta: number) => {
    if (index !== null && count > 1) {
      onIndexChange((index + delta + count) % count)
    }
  }

  useHotkeys(
    [
      {
        hotkey: "ArrowRight",
        callback: () => {
          step(1)
        },
        options: { meta: { name: "Next image" } },
      },
      {
        hotkey: "ArrowLeft",
        callback: () => {
          step(-1)
        },
        options: { meta: { name: "Previous image" } },
      },
      {
        hotkey: "Home",
        callback: () => {
          onIndexChange(0)
        },
        options: { meta: { name: "First image" } },
      },
      {
        hotkey: "End",
        callback: () => {
          onIndexChange(count - 1)
        },
        options: { meta: { name: "Last image" } },
      },
    ],
    { scope, target: popupElement, capture: true },
  )

  const moveTrack = (offset: number, settle: boolean) => {
    const element = track.current

    if (element === null) {
      return
    }

    for (const name of SETTLING_CLASSES) {
      element.classList.toggle(name, settle)
    }

    element.style.transform = offset === 0 ? "" : `translateX(${offset}px)`
  }
  const cancelSwipe = () => {
    if (swipe.current?.tracking === true) {
      moveTrack(0, true)
    }

    swipe.current = null
  }

  useEffect(() => {
    if (index === null || count < 2) {
      return
    }

    for (const neighbour of [items[(index + 1) % count], items[(index - 1 + count) % count]]) {
      if (neighbour !== undefined) {
        new Image().src = neighbour.url
      }
    }
  }, [index, items, count])

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      open={index !== null && item !== undefined}
    >
      <DialogPortal>
        <DialogBackdrop sx={styles.backdrop} />
        <DialogPrimitive.Popup
          ref={(element) => {
            popup.current = element
            setPopupElement(element)
          }}
          {...stylex.props(styles.popup)}
          initialFocus={popup}
          // The popup covers the backdrop, so a click on the empty space around the image
          // lands here; anything but the image, the buttons and the title closes it.
          onClick={(event) => {
            if (swiped.current) {
              swiped.current = false

              return
            }

            if (
              event.target instanceof Element &&
              event.target.closest("img, button, a, p") === null
            ) {
              onClose()
            }
          }}
        >
          <HotkeysProvider exclusive scope={scope}>
            <DialogPrimitive.Title {...stylex.props(styles.title)}>
              {item?.title ?? m.media_lightbox_title()}
            </DialogPrimitive.Title>
            {item === undefined || shownIndex === null ? null : (
              <>
                <LightboxBar count={count} index={shownIndex} item={item} onClose={onClose} />
                {/* The image follows the finger while it swipes, so the visitor sees the next one
                    is a drag away, and a short swipe can be taken back. It commits on distance
                    or on a flick, settles back otherwise, and a second finger (a pinch) drops
                    the swipe. */}
                <div
                  onPointerCancel={cancelSwipe}
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse" || count < 2) {
                      return
                    }

                    if (!event.isPrimary) {
                      cancelSwipe()

                      return
                    }

                    swipe.current = {
                      pointerId: event.pointerId,
                      x: event.clientX,
                      y: event.clientY,
                      lastX: event.clientX,
                      lastTime: event.timeStamp,
                      velocity: 0,
                      tracking: false,
                    }
                  }}
                  onPointerMove={(event) => {
                    const current = swipe.current

                    if (current === null || event.pointerId !== current.pointerId) {
                      return
                    }

                    const dx = event.clientX - current.x
                    const dy = event.clientY - current.y

                    if (!current.tracking) {
                      if (Math.abs(dy) > SWIPE_SLOP && Math.abs(dy) >= Math.abs(dx)) {
                        swipe.current = null

                        return
                      }

                      if (Math.abs(dx) <= SWIPE_SLOP) {
                        return
                      }

                      current.tracking = true
                      event.currentTarget.setPointerCapture(event.pointerId)
                    }

                    const elapsed = event.timeStamp - current.lastTime

                    if (elapsed > 0) {
                      current.velocity = (event.clientX - current.lastX) / elapsed
                    }

                    current.lastX = event.clientX
                    current.lastTime = event.timeStamp
                    moveTrack(dx, false)
                  }}
                  onPointerUp={(event) => {
                    const current = swipe.current

                    swipe.current = null

                    if (current === null || !current.tracking) {
                      return
                    }

                    const dx = event.clientX - current.x
                    // A finger that stopped before lifting has no flick left in it.
                    const velocity = event.timeStamp - current.lastTime > 80 ? 0 : current.velocity

                    // The release still fires a click on the popup, which must not close it.
                    swiped.current = true

                    if (
                      Math.abs(dx) > SWIPE_DISTANCE ||
                      (Math.abs(velocity) > SWIPE_VELOCITY && Math.sign(velocity) === Math.sign(dx))
                    ) {
                      moveTrack(0, false)
                      step(dx < 0 ? 1 : -1)
                    } else {
                      moveTrack(0, true)
                    }
                  }}
                  sx={styles.stage}
                >
                  <div ref={track} sx={styles.track}>
                    <LightboxImage key={item.id} alt={item.title} src={item.url} />
                  </div>
                </div>
                {count > 1 ? (
                  <>
                    <OverlayButton
                      iconOnly
                      label={m.media_lightbox_previous()}
                      large
                      onClick={() => {
                        step(-1)
                      }}
                      sx={[styles.nav, styles.prev]}
                    >
                      <ChevronLeft size={22} />
                    </OverlayButton>
                    <OverlayButton
                      iconOnly
                      label={m.media_lightbox_next()}
                      large
                      onClick={() => {
                        step(1)
                      }}
                      sx={[styles.nav, styles.next]}
                    >
                      <ChevronRight size={22} />
                    </OverlayButton>
                  </>
                ) : null}
              </>
            )}
          </HotkeysProvider>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  )
}
