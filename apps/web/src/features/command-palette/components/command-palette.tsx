import * as stylex from "@stylexjs/stylex"
import { CommandDialog, CommandDialogPopup } from "@taiyomoe/ui/components/ui/command"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"
import { HotkeysProvider } from "@tanstack/react-hotkeys"
import { useRef } from "react"
import { PaletteBody } from "@/features/command-palette/components/palette-body"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  popup: {
    maxHeight: { default: "min(36rem, 80dvh)", [breakpoints.maxSm]: "none" },
    // The preview pane is always there from `lg`, so the palette keeps one width. It used to
    // appear only with a media, group or user among the rows: typing then widened the centred
    // palette by 20rem and back, moving the field being typed in.
    maxWidth: {
      default: "42rem",
      [breakpoints.lg]: "62rem",
      [breakpoints.maxSm]: "none",
    },
  },
})

export function CommandPalette({
  open,
  initialQuery,
  onOpenChange,
}: {
  open: boolean
  initialQuery: string
  onOpenChange: (open: boolean) => void
}) {
  const escapeRef = useRef<(() => boolean) | null>(null)

  return (
    <CommandDialog
      onOpenChange={(next, details) => {
        if (!next && details.reason === "escape-key" && escapeRef.current?.() === true) {
          details.cancel()

          return
        }

        onOpenChange(next)
      }}
      open={open}
    >
      <CommandDialogPopup
        aria-label={m.palette_label()}
        portalProps={{ keepMounted: true }}
        sx={styles.popup}
      >
        <HotkeysProvider enabled={open} exclusive scope="command-palette">
          <PaletteBody
            escapeRef={escapeRef}
            initialQuery={initialQuery}
            open={open}
            onClose={() => {
              onOpenChange(false)
            }}
          />
        </HotkeysProvider>
      </CommandDialogPopup>
    </CommandDialog>
  )
}
