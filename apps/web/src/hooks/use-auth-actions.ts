import { authClient } from "@taiyomoe/auth/client"
import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"
import { forgetRecentEntities } from "@/features/command-palette/lib/recent-entities"
import { disablePush } from "@/features/notifications/lib/push"
import { clearOfflineChapters } from "@/features/offline/hooks/use-offline-chapters"
import { resetReaderSettingsSync } from "@/features/reader/hooks/use-reader-settings"
import { type AccountState, createAuthActions } from "@/lib/auth"

const accountState: AccountState = {
  clearOnSignOut: [disablePush, clearOfflineChapters],
  reset: [resetReaderSettingsSync, forgetRecentEntities],
}

export const useAuthActions = (callbackURL?: string) => {
  const queryClient = useQueryClient()
  const router = useRouter()

  return createAuthActions({
    client: authClient,
    queryClient,
    router: {
      invalidate: () => router.invalidate(),
      navigate: (options) => router.navigate(options),
    },
    callbackURL,
    accountState,
  })
}
