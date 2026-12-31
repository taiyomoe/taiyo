import { useSyncExternalStore } from "react"

const NOTICE_KEY = "taiyo:home:closure-notice-dismissed"
const listeners = new Set<() => void>()
let dismissedThisSession = false
const readDismissed = () => {
  if (dismissedThisSession) {
    return true
  }

  try {
    return localStorage.getItem(NOTICE_KEY) === "1"
  } catch {
    return false
  }
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

/**
 * Whether the visitor still has to see the closure notice. The server cannot read the dismissal,
 * so it renders nothing and the notice appears after hydration, rather than flashing for someone
 * who already closed it.
 */
export function useClosureNotice() {
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true)

  return {
    visible: !dismissed,
    dismiss: () => {
      try {
        localStorage.setItem(NOTICE_KEY, "1")
      } catch {
        dismissedThisSession = true
      }

      for (const listener of listeners) {
        listener()
      }
    },
  }
}
