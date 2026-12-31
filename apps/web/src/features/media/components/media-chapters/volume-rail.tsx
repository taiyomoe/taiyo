import * as stylex from "@stylexjs/stylex"
import { breakpoints, colors, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import type { MediaChapterFacets } from "@/features/chapters/api/chapters"
import { VolumeItem } from "@/features/media/components/media-chapters/volume-item"
import { NO_VOLUME, getVolumeName } from "@/features/media/lib/chapter-volumes"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  rail: {
    margin: 0,
    padding: "0.375rem",
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.125rem",
    listStyle: "none",
    // Reaching the end of the rail must not hand the swipe to the page (a horizontal overscroll
    // reads as "back" on some phones) or, on wide screens, scroll the page behind it.
    overscrollBehavior: "contain",
    backgroundColor: colors.well,
    boxShadow: shadows.sunken,
    display: "flex",
    flexDirection: { [breakpoints.xl]: "column", default: "row" },
    scrollbarWidth: { [breakpoints.xl]: "thin", default: "none" },
    maxHeight: { [breakpoints.xl]: "calc(100svh - var(--navbar-height) - 2rem)", default: null },
    overflowX: { [breakpoints.xl]: "hidden", default: "auto" },
    overflowY: { [breakpoints.xl]: "auto", default: "hidden" },
  },
  nav: {
    position: { [breakpoints.xl]: "sticky", default: "static" },
    minWidth: 0,
    top: "calc(var(--navbar-height) + 1rem)",
  },
})
const getRange = (first: number, last: number) =>
  first === last ? m.chapter_number({ number: first }) : m.media_chapters_range({ first, last })

export function VolumeRail({
  facets,
  selected,
  onSelect,
}: {
  facets: MediaChapterFacets
  selected: string | undefined
  onSelect: (volume: string | undefined) => void
}) {
  const first = Math.min(...facets.volumes.map((volume) => volume.firstNumber))
  const last = Math.max(...facets.volumes.map((volume) => volume.lastNumber))

  return (
    <nav aria-label={m.media_chapters_volumes()} sx={styles.nav}>
      <ul sx={styles.rail}>
        <VolumeItem
          active={selected === undefined}
          count={facets.total}
          name={m.media_chapters_all()}
          onClick={() => {
            onSelect(undefined)
          }}
          range={facets.total === 0 ? null : getRange(first, last)}
        />
        {facets.volumes.map((volume) => {
          const value = volume.volume ?? NO_VOLUME

          return (
            <VolumeItem
              key={value}
              active={selected === value}
              count={volume.count}
              name={getVolumeName(volume.volume)}
              onClick={() => {
                onSelect(value)
              }}
              range={getRange(volume.firstNumber, volume.lastNumber)}
            />
          )
        })}
      </ul>
    </nav>
  )
}
