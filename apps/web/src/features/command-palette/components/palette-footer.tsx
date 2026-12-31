import * as stylex from "@stylexjs/stylex"
import { ChevronDown, ChevronUp, Enter } from "@taiyomoe/ui/components/icons"
import { CommandFooter } from "@taiyomoe/ui/components/ui/command"
import { Kbd, KbdGroup } from "@taiyomoe/ui/components/ui/kbd"
import { LabelStack } from "@taiyomoe/ui/components/ui/label-stack"
import { breakpoints, colors, consts, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { m } from "@/paraglide/messages"

// Every label the Enter hint can show. They share one grid cell, so the hint is always as wide
// as the longest: as the arrow keys move the highlight between a link and a command, its label
// switched between "Open", "Copy" and "Run" and the keys beside it shifted on every press.
const PRIMARY_LABELS = [
  m.palette_footer_open,
  m.palette_footer_copy,
  m.palette_footer_show,
  m.palette_footer_run,
]
const styles = stylex.create({
  footer: {
    display: { default: "none", [breakpoints.sm]: "flex" },
  },
  group: {
    gap: "1rem",
    alignItems: "center",
    display: "flex",
  },
  hint: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
  },
  key: {
    borderRadius: `calc(${radius.xxl} - 0.75rem - 1px)`,
  },
  button: {
    font: "inherit",
    padding: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: {
      default: "inherit",
      [consts.hover]: { default: "inherit", ":hover": colors.foreground },
    },
    cursor: "pointer",
  },
  // Hidden but still taking its space, so the hints never move as the highlight does.
  hidden: {
    visibility: "hidden",
  },
})

export function PaletteFooter({
  primary,
  hasActions,
  nested,
  onOpenActions,
}: {
  primary: string | null
  hasActions: boolean
  nested: boolean
  onOpenActions: () => void
}) {
  return (
    <CommandFooter sx={styles.footer}>
      <div sx={styles.group}>
        <div sx={styles.hint}>
          <KbdGroup sx={styles.key}>
            <Kbd>
              <ChevronUp />
            </Kbd>
            <Kbd>
              <ChevronDown />
            </Kbd>
          </KbdGroup>
          <span>{m.palette_footer_navigate()}</span>
        </div>
        {nested ? (
          <div sx={styles.hint}>
            <Kbd sx={styles.key}>Esc</Kbd>
            <span>{m.palette_footer_back()}</span>
          </div>
        ) : null}
      </div>
      <div sx={styles.group}>
        <div sx={[styles.hint, primary === null && styles.hidden]}>
          <LabelStack
            align="end"
            current={primary}
            labels={PRIMARY_LABELS.map((label) => label())}
          />
          <Kbd sx={styles.key}>
            <Enter />
          </Kbd>
        </div>
        <button
          disabled={!hasActions}
          onClick={onOpenActions}
          sx={[styles.hint, styles.button, !hasActions && styles.hidden]}
          type="button"
        >
          <span>{m.palette_actions()}</span>
          <Kbd sx={styles.key}>Tab</Kbd>
        </button>
      </div>
    </CommandFooter>
  )
}
