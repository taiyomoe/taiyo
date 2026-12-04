import { ShelfIllustration } from "@taiyomoe/ui/components/illustrations"
import { MediaImagesEmpty } from "@/features/media/components/media-images-empty"
import { m } from "@/paraglide/messages"

export function PickTitleEmpty({ description }: { description: string }) {
  return (
    <MediaImagesEmpty
      description={description}
      illustration={<ShelfIllustration />}
      title={m.media_images_pick_title()}
    />
  )
}
