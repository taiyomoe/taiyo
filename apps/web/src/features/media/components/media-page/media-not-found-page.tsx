import { SignpostIllustration } from "@taiyomoe/ui/components/illustrations"
import { NotFoundPage } from "@/components/boundaries/not-found-page"
import { m } from "@/paraglide/messages"

export function MediaNotFoundPage() {
  return (
    <NotFoundPage
      back={{ label: m.media_back(), to: "/media" }}
      description={m.media_not_found_description()}
      illustration={<SignpostIllustration />}
      title={m.media_not_found_title()}
    />
  )
}
