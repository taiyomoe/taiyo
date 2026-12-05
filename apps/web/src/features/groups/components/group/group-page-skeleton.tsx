import { AppShell } from "@/components/shell/app-shell"
import { ProfileSkeleton } from "@/features/users/components/profile/profile-skeleton"

export function GroupPageSkeleton() {
  return (
    <AppShell overlayNavbar>
      <ProfileSkeleton />
    </AppShell>
  )
}
