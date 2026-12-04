import * as stylex from "@stylexjs/stylex"
import { Spinner } from "@taiyomoe/ui/components/ui/spinner"
import { media } from "@taiyomoe/ui/styles/tokens.stylex"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  splash: {
    inset: 0,
    alignItems: "center",
    backgroundColor: media.background,
    color: media.mutedForeground,
    display: "flex",
    justifyContent: "center",
    position: "fixed",
  },
})

export function ReaderSplash() {
  return (
    <div aria-busy="true" aria-label={m.reader_loading()} role="status" sx={styles.splash}>
      <Spinner size={28} />
    </div>
  )
}
