import * as stylex from "@stylexjs/stylex"
import { Close } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { DialogPrimitive } from "@taiyomoe/ui/components/ui/dialog"
import { toastManager } from "@taiyomoe/ui/components/ui/toast"
import { breakpoints, colors, consts, font, media, motion } from "@taiyomoe/ui/styles/tokens.stylex"
import { useEffect, useRef, useState } from "react"
import type { ShopLootBox } from "@/features/shop/api/shop"
import type { ShopViewer } from "@/features/shop/components/items/item-preview"
import { RevealCard } from "@/features/shop/components/opening/reveal-card"
import { useOpeningSequence } from "@/features/shop/components/opening/use-opening-sequence"
import { SoundToggle } from "@/features/shop/components/sound-toggle"
import { StageCanvas } from "@/features/shop/components/treasury/stage-canvas"
import { toEquipPatch } from "@/features/shop/lib/equip-patch"
import { shopStage } from "@/features/shop/lib/shop.stylex"
import { TIER_LABELS } from "@/features/shop/lib/tier-labels"
import { useSoundPreference } from "@/features/shop/lib/use-sound-preference"
import { useChestScene } from "@/features/shop/scene/use-chest-scene"
import { useEquipCosmetics } from "@/features/users/api/profile"
import { getCosmeticLabel } from "@/features/users/lib/cosmetic-labels"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const fadeUp = stylex.keyframes({
  "0%": { opacity: 0, transform: "translateY(12px)" },
  "100%": { opacity: 1, transform: "translateY(0)" },
})
const fadeIn = stylex.keyframes({
  "0%": { opacity: 0 },
  "100%": { opacity: 1 },
})
const styles = stylex.create({
  // A full-screen takeover, so it gets a modal's budget: in on the strong ease-out, out faster
  // than it came in.
  backdrop: {
    inset: 0,
    backgroundColor: shopStage.void,
    opacity: { default: 1, ":is([data-ending-style])": 0, ":is([data-starting-style])": 0 },
    position: "fixed",
    transitionDuration: { default: "320ms", ":is([data-ending-style])": "200ms" },
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeOut,
    zIndex: 60,
  },
  // Full screen, so its bar and its button keep clear of a notch, the status bar and the home
  // indicator.
  popup: {
    inset: 0,
    color: colors.highlight,
    display: "flex",
    flexDirection: "column",
    opacity: { default: 1, ":is([data-ending-style])": 0, ":is([data-starting-style])": 0 },
    outlineStyle: "none",
    position: "fixed",
    transitionDuration: { default: "420ms", ":is([data-ending-style])": "240ms" },
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeOut,
    zIndex: 61,
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    paddingLeft: "env(safe-area-inset-left, 0px)",
    paddingRight: "env(safe-area-inset-right, 0px)",
    paddingTop: "env(safe-area-inset-top, 0px)",
  },
  bar: {
    padding: { default: "1rem 1.25rem", [breakpoints.md]: "1.5rem 2rem" },
    gap: "1rem",
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    position: "relative",
  },
  heading: {
    gap: "0.125rem",
    display: "flex",
    flexDirection: "column",
  },
  title: {
    margin: 0,
    fontSize: "1rem",
    fontWeight: font.weightBold,
  },
  status: {
    margin: 0,
    color: media.subtleForeground,
    fontSize: "0.8125rem",
  },
  tools: {
    gap: "0.25rem",
    alignItems: "center",
    display: "flex",
  },
  ghost: {
    color: {
      default: media.mutedForeground,
      [consts.hover]: { default: media.mutedForeground, ":hover": colors.highlight },
    },
  },
  reveal: {
    paddingInline: "1.25rem",
    alignItems: "flex-start",
    display: "flex",
    flexGrow: 1,
    justifyContent: "center",
    pointerEvents: "none",
    position: "relative",
    paddingTop: "4svh",
  },
  // Packed from the bottom, so an error line that turns up after a click grows the footer upward
  // instead of pushing the buttons down under the pointer.
  footer: {
    padding: "1.5rem",
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    position: "relative",
    minHeight: "7rem",
  },
  actions: {
    gap: "0.75rem",
    animationDuration: motion.enterLarge,
    animationFillMode: "both",
    animationName: { default: fadeUp, [consts.reducedMotion]: fadeIn },
    animationTimingFunction: motion.easeOut,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  balance: {
    color: media.subtleForeground,
    fontFamily: font.mono,
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
  },
  error: {
    color: shopStage.danger,
    fontSize: "0.875rem",
  },
})

export function OpeningOverlay({
  box,
  viewer,
  username,
  onClose,
}: {
  box: ShopLootBox
  viewer: ShopViewer
  username: string
  onClose: () => void
}) {
  const sound = useSoundPreference()
  const { canvasRef, scene, failed } = useChestScene({ tier: box.key, mode: "opening" })
  const sequence = useOpeningSequence({ scene, sound: sound.enabled })
  const equip = useEquipCosmetics(username)
  const started = useRef(false)
  const { result, stage } = sequence
  const busy = stage === "charging" || stage === "burst"
  const label = TIER_LABELS[box.key].name()
  // The overlay owns its open state. Uncontrolled, an Escape during the charge closed the dialog
  // even though the guard below skipped `onClose`, leaving it mounted and invisible so the open
  // button did nothing; and every close unmounted it before the fade-out could play. Now a close is
  // refused while the chest is opening, and the parent hears about it once the exit has finished.
  const [open, setOpen] = useState(true)
  const close = () => {
    if (!busy) {
      setOpen(false)
    }
  }

  useEffect(() => {
    if ((scene !== null || failed) && !started.current) {
      started.current = true
      sequence.start(box.key)
    }
  })

  return (
    <DialogPrimitive.Root
      onOpenChange={(next) => {
        if (!next) {
          close()
        }
      }}
      onOpenChangeComplete={(next) => {
        if (!next) {
          onClose()
        }
      }}
      open={open}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop {...stylex.props(styles.backdrop)} />
        <DialogPrimitive.Popup {...stylex.props(styles.popup)}>
          <StageCanvas canvasRef={canvasRef} failed={failed} tier={box.key} />
          <header sx={styles.bar}>
            <div sx={styles.heading}>
              <DialogPrimitive.Title {...stylex.props(styles.title)}>
                {m.shop_opening_title({ box: label })}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description {...stylex.props(styles.status)}>
                {stage === "charging"
                  ? m.shop_opening_charging()
                  : m.shop_box_duplicate_refund({
                      refund: box.duplicateRefund.toLocaleString(getLocale()),
                    })}
              </DialogPrimitive.Description>
            </div>
            <div sx={styles.tools}>
              <SoundToggle enabled={sound.enabled} onToggle={sound.toggle} />
              <Button
                aria-label={m.shop_opening_done()}
                disabled={busy}
                onClick={close}
                size="icon-sm"
                sx={styles.ghost}
                variant="ghost"
              >
                <Close size={18} />
              </Button>
            </div>
          </header>
          <div sx={styles.reveal}>
            {result !== null && (stage === "reveal" || stage === "done") ? (
              <RevealCard opening={result} viewer={viewer} />
            ) : null}
          </div>
          <footer sx={styles.footer}>
            {stage === "failed" ? (
              <span role="alert" sx={styles.error}>
                {getErrorMessage(sequence.error)}
              </span>
            ) : null}
            {equip.isError ? (
              <span role="alert" sx={styles.error}>
                {getErrorMessage(equip.error)}
              </span>
            ) : null}
            {result !== null && stage === "done" ? (
              <>
                <div sx={styles.actions}>
                  <Button onClick={close} sx={styles.ghost} variant="ghost">
                    {m.shop_opening_done()}
                  </Button>
                  <Button
                    disabled={result.balance < box.price || box.owned >= box.total}
                    onClick={() => {
                      sequence.start(box.key)
                    }}
                    variant="outline"
                  >
                    {m.shop_opening_again({ price: box.price.toLocaleString(getLocale()) })}
                  </Button>
                  <Button
                    loading={equip.isPending}
                    onClick={() => {
                      const patch = toEquipPatch(result.item.kind, result.item.key)

                      if (patch === null) {
                        return
                      }

                      equip.mutate(patch, {
                        onSuccess: () => {
                          toastManager.add({
                            title: m.shop_equipped_toast({
                              name: getCosmeticLabel(result.item.kind, result.item.key),
                            }),
                            type: "success",
                          })
                          close()
                        },
                      })
                    }}
                  >
                    {m.shop_opening_equip()}
                  </Button>
                </div>
                <span sx={styles.balance}>
                  {m.shop_points({ points: result.balance.toLocaleString(getLocale()) })}
                </span>
              </>
            ) : null}
            {stage === "failed" ? (
              <Button onClick={close} variant="outline">
                {m.shop_opening_done()}
              </Button>
            ) : null}
          </footer>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
