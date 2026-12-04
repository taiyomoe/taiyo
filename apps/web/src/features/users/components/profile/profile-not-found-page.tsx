import { SignpostIllustration } from "@taiyomoe/ui/components/illustrations"
import { NotFoundPage } from "@/components/boundaries/not-found-page"
import { m } from "@/paraglide/messages"

export function ProfileNotFoundPage() {
  return (
    <NotFoundPage
      back={{ label: m.not_found_back_home(), to: "/" }}
      description={m.profile_not_found_description()}
      illustration={<SignpostIllustration />}
      title={m.profile_not_found_title()}
    />
  )
}
