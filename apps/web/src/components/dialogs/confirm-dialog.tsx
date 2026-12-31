import type { ReactNode } from "react"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@taiyomoe/ui/components/ui/alert-dialog"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { useHeldValue } from "@/hooks/use-held-value"
import { m } from "@/paraglide/messages"

export type Confirmation = {
  title: ReactNode
  description: string
  confirmLabel: string
  destructive?: boolean
  run: () => Promise<unknown>
}

export function ConfirmDialog({
  confirmation,
  error,
  pending,
  onClose,
}: {
  confirmation: Confirmation | null
  error: string | null
  pending: boolean
  onClose: () => void
}) {
  // Rendered from the last confirmation while the dialog plays its exit animation, so its title,
  // text and button label don't empty out as it fades.
  const [shown] = useHeldValue(confirmation)

  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      open={confirmation !== null}
    >
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.description}</AlertDialogDescription>
          <ErrorAlert message={error} />
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{m.cancel()}</AlertDialogClose>
          <Button
            disabled={pending}
            onClick={() => {
              void confirmation
                ?.run()
                .then(onClose)
                .catch(() => {})
            }}
            variant={shown?.destructive === true ? "destructive" : "default"}
          >
            {shown?.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
