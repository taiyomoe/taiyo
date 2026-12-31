import * as stylex from "@stylexjs/stylex"
import { Button } from "@taiyomoe/ui/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@taiyomoe/ui/components/ui/dialog"
import { toastManager } from "@taiyomoe/ui/components/ui/toast"
import { colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useState } from "react"
import { type ShopItem, useBuyShopItem } from "@/features/shop/api/shop"
import { ItemPreview, type ShopViewer } from "@/features/shop/components/items/item-preview"
import { PointsAmount } from "@/features/shop/components/points-amount"
import { createChestAudio } from "@/features/shop/lib/chest-audio"
import { useSoundPreference } from "@/features/shop/lib/use-sound-preference"
import { getCosmeticLabel } from "@/features/users/lib/cosmetic-labels"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const styles = stylex.create({
  preview: {
    borderRadius: radius.xl,
    paddingBlock: "1.75rem",
    paddingInline: "1rem",
    alignItems: "center",
    backgroundColor: colors.well,
    display: "flex",
    justifyContent: "center",
    marginBottom: "1rem",
    minHeight: "8rem",
  },
  row: {
    paddingBlock: "0.25rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    fontSize: "0.875rem",
    justifyContent: "space-between",
  },
  value: {
    color: colors.foreground,
  },
})

export function PurchaseDialog({
  item,
  price,
  balance,
  viewer,
  onClose,
}: {
  item: ShopItem
  price: number
  balance: number
  viewer: ShopViewer
  onClose: () => void
}) {
  const buy = useBuyShopItem()
  const sound = useSoundPreference()
  const name = getCosmeticLabel(item.kind, item.key)
  // The dialog owns its open state and tells the parent only once the exit has played: unmounting
  // it from `onOpenChange` cut the exit transition off and the dialog vanished in one frame.
  const [open, setOpen] = useState(true)
  // A purchase updates the cached balance while the dialog is still fading out, so the rows show
  // the balance the dialog opened with instead of recomputing "after" from the new one.
  const [shownBalance] = useState(balance)

  return (
    <Dialog
      onOpenChange={setOpen}
      onOpenChangeComplete={(next) => {
        if (!next) {
          onClose()
        }
      }}
      open={open}
    >
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{m.shop_confirm_title({ name })}</DialogTitle>
          <DialogDescription>
            {m.shop_confirm_description({ price: price.toLocaleString(getLocale()) })}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div sx={styles.preview}>
            <ItemPreview itemKey={item.key} kind={item.kind} size="5rem" viewer={viewer} />
          </div>
          <div sx={styles.row}>
            <span>{m.shop_balance_label()}</span>
            <PointsAmount points={shownBalance} sx={styles.value} />
          </div>
          <div sx={styles.row}>
            <span>{m.shop_confirm_balance_after()}</span>
            <PointsAmount points={shownBalance - price} sx={styles.value} />
          </div>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m.cancel()}</DialogClose>
          <Button
            disabled={balance < price || buy.isSuccess}
            loading={buy.isPending}
            onClick={() => {
              buy.mutate(
                { kind: item.kind, key: item.key },
                {
                  onSuccess: () => {
                    if (sound.enabled) {
                      const audio = createChestAudio()

                      void audio?.resume()
                      audio?.coin()
                      window.setTimeout(() => audio?.close(), 1500)
                    }

                    toastManager.add({ title: m.shop_purchased({ name }), type: "success" })
                    setOpen(false)
                  },
                  // A toast, not an alert in the panel: the error lands a second after the
                  // click, and an alert above the preview grew the dialog and moved the buy
                  // button out from under the pointer of someone about to retry.
                  onError: (error) => {
                    toastManager.add({ title: getErrorMessage(error), type: "error" })
                  },
                },
              )
            }}
          >
            {m.shop_confirm_buy({ price: price.toLocaleString(getLocale()) })}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  )
}
