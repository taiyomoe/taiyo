import { SignpostIllustration } from "@taiyomoe/ui/components/illustrations"
import { NotFoundPage } from "@/components/boundaries/not-found-page"
import { m } from "@/paraglide/messages"

export function GroupNotFoundPage() {
  return (
    <NotFoundPage
      back={{ label: m.group_back(), to: "/groups" }}
      description={m.group_not_found_description()}
      illustration={<SignpostIllustration />}
      title={m.group_not_found_title()}
    />
  )
}
