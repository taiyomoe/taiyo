import * as stylex from "@stylexjs/stylex"
import { config } from "@taiyomoe/config"
import { COMMENT_REPORT_REASONS, type CommentReportReason } from "@taiyomoe/db/constants"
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
import { Field, FieldLabel } from "@taiyomoe/ui/components/ui/field"
import { Radio, RadioGroup } from "@taiyomoe/ui/components/ui/radio-group"
import { Textarea } from "@taiyomoe/ui/components/ui/textarea"
import { toastManager } from "@taiyomoe/ui/components/ui/toast"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"
import { useState } from "react"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { COMMENT_REPORT_REASON_LABELS } from "@/features/comments/lib/report-reasons"
import { useReportReview } from "@/features/reviews/api/reviews"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  panel: {
    gap: "1.25rem",
    display: "flex",
    flexDirection: "column",
  },
  reasons: {
    gap: "0.75rem",
    display: "flex",
    flexDirection: "column",
  },
  reason: {
    gap: "0.625rem",
    alignItems: "center",
    color: colors.foreground,
    cursor: "pointer",
    display: "flex",
    fontSize: "0.875rem",
  },
})

export function ReportReviewDialog({
  reviewId,
  onClose,
}: {
  reviewId: string | null
  onClose: () => void
}) {
  const report = useReportReview()
  const [reason, setReason] = useState<CommentReportReason>("SPOILER")
  const [details, setDetails] = useState("")

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      // The form resets once the popup has faded out; resetting as it starts to close would
      // drop the error and jump the choice back mid-exit.
      onOpenChangeComplete={(open) => {
        if (!open) {
          report.reset()
          setReason("SPOILER")
          setDetails("")
        }
      }}
      open={reviewId !== null}
    >
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{m.reviews_report_title()}</DialogTitle>
          <DialogDescription>{m.reviews_report_description()}</DialogDescription>
        </DialogHeader>
        <DialogPanel sx={styles.panel}>
          <ErrorAlert message={report.isError ? getErrorMessage(report.error) : null} />
          <RadioGroup
            aria-label={m.comments_report_reason()}
            onValueChange={(value: CommentReportReason) => {
              setReason(value)
            }}
            sx={styles.reasons}
            value={reason}
          >
            {COMMENT_REPORT_REASONS.map((value) => (
              <label key={value} sx={styles.reason}>
                <Radio value={value} />
                {COMMENT_REPORT_REASON_LABELS[value]()}
              </label>
            ))}
          </RadioGroup>
          <Field>
            <FieldLabel>{m.comments_report_details()}</FieldLabel>
            <Textarea
              dir="auto"
              maxLength={config.reviews.maxReportDetailsLength}
              onChange={(event) => {
                setDetails(event.target.value)
              }}
              placeholder={m.comments_report_details_placeholder()}
              rows={3}
              value={details}
            />
          </Field>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m.cancel()}</DialogClose>
          <Button
            loading={report.isPending}
            onClick={() => {
              if (reviewId !== null) {
                report.mutate(
                  { id: reviewId, reason, details },
                  {
                    onSuccess: () => {
                      toastManager.add({ title: m.comments_report_sent(), type: "success" })
                      onClose()
                    },
                  },
                )
              }
            }}
          >
            {m.comments_report_submit()}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  )
}
