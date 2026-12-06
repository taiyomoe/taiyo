import type * as React from "react"
import * as stylex from "@stylexjs/stylex"
import type { Sx } from "../../styles/sx"

export type LabelStackAlign = "center" | "end" | "start" | "stretch"

const styles = stylex.create({
  stack: {
    display: "inline-grid",
  },
  // Every label in the first row and column, on top of each other, so the cell takes the size of
  // the largest one.
  item: {
    gap: "0.5rem",
    alignItems: "center",
    display: "inline-flex",
    gridColumnStart: 1,
    gridRowStart: 1,
    minWidth: 0,
  },
  // Hidden labels are still measured, but neither seen, clicked nor focused.
  hidden: {
    visibility: "hidden",
  },
})
const ALIGN = stylex.create({
  center: { justifyContent: "center" },
  end: { justifyContent: "flex-end" },
  start: { justifyContent: "flex-start" },
  // The child fills the cell: stacked buttons all take the width of the widest one.
  stretch: { display: "grid" },
})

export type LabelStackProps<Key extends string> = {
  /**
   * Every label the control can show. An array of strings uses each string as its own key, a
   * record maps keys to any content (text, an icon with text, a badge, even a whole button).
   */
  labels: Readonly<Record<Key, React.ReactNode>> | readonly Key[]
  /** The key of the visible label. `null` hides them all while keeping the space. */
  current: Key | null
  align?: LabelStackAlign
  sx?: Sx
}

function isLabelList<Key extends string>(
  labels: LabelStackProps<Key>["labels"],
): labels is readonly Key[] {
  return Array.isArray(labels)
}

/**
 * Every label a control can switch between, stacked in one grid cell with only the current one
 * visible. The control is always as wide as its longest label, so it keeps its size, and what sits
 * beside it doesn't move, when Follow turns into Following, Show into Hide, or a step changes the
 * label. Changing a control's width under the pointer is a layout shift the next tap can miss.
 */
export function LabelStack<Key extends string>({
  labels,
  current,
  align = "center",
  sx,
}: LabelStackProps<Key>): React.ReactElement {
  const entries: Array<[string, React.ReactNode]> = isLabelList(labels)
    ? [...new Set<string>(labels)].map((label) => [label, label])
    : Object.entries<React.ReactNode>(labels)

  return (
    <span data-slot="label-stack" sx={[styles.stack, sx]}>
      {entries.map(([key, label]) => (
        <span
          aria-hidden={key === current ? undefined : true}
          key={key}
          sx={[styles.item, ALIGN[align], key !== current && styles.hidden]}
        >
          {label}
        </span>
      ))}
    </span>
  )
}
