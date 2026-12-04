import { SignpostIllustration } from "@taiyomoe/ui/components/illustrations"
import { NotFoundContent } from "@/components/boundaries/not-found-page"
import { m } from "@/paraglide/messages"

export function ManageGroupNotFound() {
  return (
    <NotFoundContent
      back={{ label: m.manage_group_back(), to: "/dashboard/groups" }}
      description={m.group_not_found_description()}
      illustration={<SignpostIllustration />}
      title={m.group_not_found_title()}
    />
  )
}
