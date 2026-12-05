import { AlertCircle } from "@taiyomoe/ui/components/icons"
import { Alert, AlertTitle } from "@taiyomoe/ui/components/ui/alert"

export const ErrorAlert = ({ message }: { message: string | null }) =>
  message !== null && message !== "" ? (
    <Alert variant="error">
      <AlertCircle />
      <AlertTitle>{message}</AlertTitle>
    </Alert>
  ) : null
