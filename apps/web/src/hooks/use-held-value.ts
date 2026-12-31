import { useCallback, useState } from "react"

/**
 * The value, or the last one that wasn't null while it is null. A dialog closes the moment its
 * subject turns null, but it still plays its exit animation: rendered from that null, its popup
 * would empty and shrink to its header while it fades out.
 *
 * The second item, `release`, drops the held value. Call it from the dialog's
 * `onOpenChangeComplete(false)` when what the value holds should go once the exit has ended: a
 * form that must start fresh on the next opening, or a file and its decoded image.
 */
export function useHeldValue<T>(value: T | null | undefined): readonly [T | null, () => void] {
  const [held, setHeld] = useState<T | null>(value ?? null)

  if (value !== null && value !== undefined && value !== held) {
    setHeld(value)
  }

  const release = useCallback(() => {
    setHeld(null)
  }, [])

  return [value ?? held, release]
}
