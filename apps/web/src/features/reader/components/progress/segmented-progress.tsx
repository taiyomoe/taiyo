import type { ReaderDirection } from "@taiyomoe/schemas/reader-settings"
import * as stylex from "@stylexjs/stylex"
import { colors, consts, media, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  track: {
    gap: "2px",
    paddingInline: "0.5rem",
    display: "flex",
    pointerEvents: "auto",
  },
  rtl: {
    flexDirection: "row-reverse",
  },
  segment: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    cursor: "pointer",
    flexBasis: 0,
    flexGrow: 1,
    minWidth: 0,
    paddingTop: "0.75rem",
    // The bar is drawn at its hovered height and scaled down from the screen's edge. Growing
    // its `height` instead made the hovered segment taller than the rest, which raised the
    // whole bottom-anchored track and lifted every other segment by a quarter rem. Only a real
    // pointer grows it: a tap fires a hover that sticks once the finger lifts.
    "::after": {
      borderRadius: radius.full,
      backgroundColor: media.track,
      content: '""',
      display: "block",
      transform: {
        default: "scaleY(0.5)",
        [consts.hover]: { default: null, ":hover": "scaleY(1)" },
      },
      transformOrigin: "bottom",
      transitionDuration: motion.hover,
      transitionProperty: "transform, background-color",
      transitionTimingFunction: motion.easeOut,
      height: "0.5rem",
    },
  },
  loaded: {
    "::after": {
      backgroundColor: media.trackFill,
    },
  },
  read: {
    "::after": {
      backgroundColor: `color-mix(in srgb, ${colors.primary} 55%, transparent)`,
    },
  },
  current: {
    "::after": {
      backgroundColor: colors.primary,
    },
  },
})

export function SegmentedProgress({
  pageCount,
  visible,
  loaded,
  direction,
  onSeek,
}: {
  pageCount: number
  visible: readonly number[]
  loaded: ReadonlySet<number>
  direction: ReaderDirection
  onSeek: (index: number) => void
}) {
  const last = Math.max(...visible)

  return (
    <div sx={[styles.track, direction === "rtl" && styles.rtl]}>
      {Array.from({ length: pageCount }, (_, index) => (
        <button
          aria-current={visible.includes(index) ? "page" : undefined}
          aria-label={m.reader_page_label({ page: index + 1 })}
          key={index}
          onClick={() => {
            onSeek(index)
          }}
          sx={[
            styles.segment,
            loaded.has(index) && styles.loaded,
            index < last && styles.read,
            visible.includes(index) && styles.current,
          ]}
          title={m.reader_page_label({ page: index + 1 })}
          type="button"
        />
      ))}
    </div>
  )
}
