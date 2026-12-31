import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { SidebarInset, SidebarProvider } from "@taiyomoe/ui/components/ui/sidebar"
import { useQueryClient } from "@tanstack/react-query"
import { useRouteContext } from "@tanstack/react-router"
import { createContext, use, useEffect, useSyncExternalStore } from "react"
import { AppNavbar } from "@/components/shell/app-navbar"
import { type AppSidebarSection, AppSidebar } from "@/components/shell/app-sidebar"
import { ShellCommands } from "@/components/shell/shell-commands"
import { uploadStore } from "@/features/uploads/lib/chapter-batch/upload-store"
import { createLazyComponent } from "@/lib/lazy-component"
import { useOptionalSession } from "@/lib/session"

// Both only show in rare states, so they download when that state starts.
const UploadTray = createLazyComponent(
  async () => (await import("@/components/shell/upload-tray")).UploadTray,
)
const ImpersonationBar = createLazyComponent(
  async () => (await import("@/components/shell/impersonation-bar")).ImpersonationBar,
)
// Whether a component renders inside an `AppShell`. The router's fallback pending state reads it:
// in the dashboard's outlet it fills the content area, and on a page that brings its own shell it
// brings one too, rather than painting a second shell or none.
const AppShellContext = createContext(false)
const styles = stylex.create({
  provider: {
    // The bar itself is 4.5rem; above it sits the safe-area inset (the status bar of a home-screen
    // app, 0 in a browser tab), so everything offset by the bar also clears the notch.
    "--navbar-height": "calc(4.5rem + env(safe-area-inset-top, 0px))",
    flexDirection: "column",
  },
  body: {
    flex: "1",
    display: "flex",
    minHeight: 0,
    paddingTop: "var(--navbar-height)",
  },
  inset: {
    minWidth: 0,
  },
})

export function AppShell({
  overlayNavbar = false,
  sections,
  children,
}: {
  overlayNavbar?: boolean
  sections?: readonly AppSidebarSection[]
  children: ReactNode
}) {
  const { sidebarPrefs } = useRouteContext({ from: "__root__" })
  const session = useOptionalSession()

  return (
    <SidebarProvider
      data-app-shell=""
      defaultOpen={sidebarPrefs.defaultOpen}
      defaultWidth={sidebarPrefs.defaultWidth ?? 248}
      sx={styles.provider}
    >
      <AppNavbar overlay={overlayNavbar} user={session?.user ?? null} />
      <div sx={styles.body}>
        <AppSidebar fullHeight={overlayNavbar} sections={sections} />
        <SidebarInset sx={styles.inset}>
          <AppShellContext value>{children}</AppShellContext>
        </SidebarInset>
      </div>
      <ActiveUploads />
      {typeof session?.session.impersonatedBy === "string" ? <ImpersonationBar /> : null}
      <ShellCommands />
    </SidebarProvider>
  )
}

/** True inside an `AppShell`'s content area. */
export const useInAppShell = () => use(AppShellContext)

function ActiveUploads() {
  const queryClient = useQueryClient()
  const uploading = useSyncExternalStore(
    uploadStore.subscribe,
    () => uploadStore.getSnapshot().length > 0,
    () => false,
  )

  useEffect(() => {
    uploadStore.connect(queryClient)
  }, [queryClient])

  return uploading ? <UploadTray /> : null
}
