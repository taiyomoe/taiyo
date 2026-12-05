import * as stylex from "@stylexjs/stylex"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react"
import { type FocusEvent, type PointerEvent, useEffect, useState } from "react"
import type { FeaturedMedia } from "@/features/media/api/medias"
import { CarouselDots } from "@/components/carousel-dots/carousel-dots"
import { layout } from "@/components/layout/layout.stylex"
import { FeaturedSlide } from "@/features/home/components/featured/featured-slide"
import { featuredStyles } from "@/features/home/components/featured/featured-styles"
import { useDocumentHidden } from "@/features/home/hooks/use-document-hidden"
import { usePrefersReducedMotion } from "@/features/home/hooks/use-prefers-reduced-motion"
import { m } from "@/paraglide/messages"

type EmblaApi = NonNullable<UseEmblaCarouselType[1]>

const styles = stylex.create({
  viewport: {
    overflow: "hidden",
  },
  container: {
    display: "flex",
    touchAction: "pan-y pinch-zoom",
  },
  dots: {
    position: "absolute",
    bottom: { default: "0.375rem", [breakpoints.md]: "0.5rem" },
    right: {
      default: `calc(max(0px, (100% - ${layout.pageWidth}) / 2) + 1.25rem - 0.1875rem)`,
      [breakpoints.md]: `calc(max(0px, (100% - ${layout.pageWidth}) / 2) + 2rem - 0.25rem)`,
    },
  },
})

export function FeaturedCarouselView({ medias }: { medias: FeaturedMedia[] }) {
  const [viewportRef, emblaApi] = useEmblaCarousel({ loop: true, duration: 32 })
  const [selected, setSelected] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dragging, setDragging] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  const hidden = useDocumentHidden()
  const autoplay = emblaApi !== undefined && medias.length > 1 && !reducedMotion
  const paused = hovered || focused || dragging || hidden

  useEffect(() => {
    const onSelect = (api: EmblaApi) => {
      setSelected(api.selectedSnap())
    }
    const onPointerDown = () => {
      setDragging(true)
    }
    const onPointerUp = () => {
      setDragging(false)
    }

    emblaApi?.on("select", onSelect)
    emblaApi?.on("pointerdown", onPointerDown)
    emblaApi?.on("pointerup", onPointerUp)

    return () => {
      emblaApi?.off("select", onSelect)
      emblaApi?.off("pointerdown", onPointerDown)
      emblaApi?.off("pointerup", onPointerUp)
    }
  }, [emblaApi])

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      setHovered(true)
    }
  }
  const onFocus = (event: FocusEvent) => {
    if (event.target.matches(":focus-visible")) {
      setFocused(true)
    }
  }
  const onBlur = (event: FocusEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocused(false)
    }
  }

  return (
    <section
      aria-label={m.home_featured_label()}
      aria-roledescription="carousel"
      onBlur={onBlur}
      onFocus={onFocus}
      onPointerEnter={onPointerEnter}
      onPointerLeave={() => {
        setHovered(false)
      }}
      sx={featuredStyles.root}
    >
      <div ref={viewportRef} sx={styles.viewport}>
        <div sx={styles.container}>
          {medias.map((media, index) => (
            <FeaturedSlide key={media.id} index={index} media={media} total={medias.length} />
          ))}
        </div>
      </div>
      {medias.length > 1 ? (
        <CarouselDots
          autoplay={autoplay}
          items={medias.map((media, index) => ({
            key: media.id,
            label: m.home_featured_go_to({ title: media.title ?? index + 1 }),
          }))}
          onComplete={() => emblaApi?.goToNext()}
          // A dot jumps straight to its slide under reduced motion: sliding across the whole
          // banner is movement the visitor asked to be spared. Dragging still tracks the finger.
          onSelect={(index) => emblaApi?.goTo(index, reducedMotion)}
          paused={paused}
          reducedMotion={reducedMotion}
          selected={selected}
          sx={styles.dots}
        />
      ) : null}
    </section>
  )
}
