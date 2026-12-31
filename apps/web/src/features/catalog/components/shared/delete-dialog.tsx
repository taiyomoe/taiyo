import type { IconProps } from "@taiyomoe/ui/components/icons"
import type { ReactElement, ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { AlertTriangle, Info } from "@taiyomoe/ui/components/icons"
import { Alert, AlertDescription, AlertTitle } from "@taiyomoe/ui/components/ui/alert"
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
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { range } from "remeda"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { useHeldValue } from "@/hooks/use-held-value"
import { m } from "@/paraglide/messages"

export type DeleteConsequence = {
  icon: (props: IconProps) => ReactElement
  text: string
}

type DeleteRequest = {
  title: ReactNode
  description: string
  consequences: readonly DeleteConsequence[] | undefined
  loadError: string | null
  restorable: boolean
  blockedReason?: string | undefined
  confirmLabel: string
}

const styles = stylex.create({
  body: {
    gap: "1rem",
    paddingInline: "1.5rem",
    display: "flex",
    flexDirection: "column",
    paddingBottom: "1.5rem",
  },
  heading: {
    margin: 0,
    color: colors.mutedForeground,
    fontSize: "0.8125rem",
    fontWeight: 600,
    letterSpacing: "0.02em",
    textTransform: "uppercase",
  },
  list: {
    margin: 0,
    padding: 0,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderStyle: "solid",
    borderWidth: 1,
    listStyle: "none",
    overflow: "hidden",
  },
  item: {
    gap: "0.75rem",
    paddingBlock: "0.625rem",
    paddingInline: "0.875rem",
    alignItems: "center",
    display: "flex",
    fontSize: "0.875rem",
    lineHeight: 1.4,
    borderTopColor: colors.border,
    borderTopStyle: { default: "solid", ":first-child": "none" },
    borderTopWidth: 1,
  },
  icon: {
    color: colors.mutedForeground,
    flexShrink: 0,
    height: "1rem",
    width: "1rem",
  },
  // A placeholder consequence keeps the line's box: the icon, and a text line in the item's type,
  // so the dialog does not shrink when the consequences arrive.
  skeletonIcon: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: "1rem",
    width: "1rem",
  },
  skeletonText: {
    width: "70%",
  },
})

export function DeleteDialog({
  request,
  pending,
  error,
  onConfirm,
  onClose,
}: {
  request: DeleteRequest | null
  pending: boolean
  error: string | null
  onConfirm: () => void
  onClose: () => void
}) {
  // Rendered from the last request while the dialog plays its exit animation, so it doesn't
  // empty out and shrink to its header as it fades.
  const [shown] = useHeldValue(request)
  const consequences = shown?.consequences
  const blocked = shown?.blockedReason !== undefined

  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      open={request !== null}
    >
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <div sx={styles.body}>
          {blocked ? (
            <Alert variant="warning">
              <AlertTriangle />
              <AlertTitle>{m.catalog_delete_blocked()}</AlertTitle>
              <AlertDescription>{shown.blockedReason}</AlertDescription>
            </Alert>
          ) : (
            <>
              <h3 sx={styles.heading}>{m.catalog_delete_consequences()}</h3>
              <ErrorAlert message={shown?.loadError ?? null} />
              {(shown?.loadError ?? null) === null ? (
                <ul aria-busy={consequences === undefined} sx={styles.list}>
                  {consequences === undefined
                    ? range(0, 4).map((index) => (
                        <li key={index} sx={styles.item}>
                          <Skeleton sx={styles.skeletonIcon} />
                          <Skeleton sx={styles.skeletonText} text />
                        </li>
                      ))
                    : consequences.map(({ icon: Icon, text }) => (
                        <li key={text} sx={styles.item}>
                          <Icon {...stylex.props(styles.icon)} />
                          {text}
                        </li>
                      ))}
                </ul>
              ) : null}
              <Alert variant={shown?.restorable === true ? "info" : "warning"}>
                {shown?.restorable === true ? <Info /> : <AlertTriangle />}
                <AlertTitle>
                  {shown?.restorable === true
                    ? m.catalog_delete_restorable()
                    : m.catalog_delete_permanent()}
                </AlertTitle>
              </Alert>
            </>
          )}
          <ErrorAlert message={error} />
        </div>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{m.cancel()}</AlertDialogClose>
          <Button
            disabled={blocked || consequences === undefined || (shown?.loadError ?? null) !== null}
            loading={pending}
            onClick={onConfirm}
            variant="destructive"
          >
            {shown?.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
