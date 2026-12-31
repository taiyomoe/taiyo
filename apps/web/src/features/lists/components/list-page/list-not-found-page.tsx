import { SignpostIllustration } from "@taiyomoe/ui/components/illustrations"
import { NotFoundPage } from "@/components/boundaries/not-found-page"
import { m } from "@/paraglide/messages"

export function ListNotFoundPage() {
  return (
    <NotFoundPage
      back={{ label: m.list_back(), to: "/lists" }}
      description={m.list_not_found_description()}
      illustration={<SignpostIllustration />}
      title={m.list_not_found_title()}
    />
  )
}
