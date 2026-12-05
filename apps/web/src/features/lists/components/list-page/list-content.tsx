import { useSuspenseQuery } from "@tanstack/react-query"
import { useDeferredValue } from "react"
import { listQueryOptions } from "@/features/lists/api/lists"
import { ListHeader } from "@/features/lists/components/list-page/list-header"
import { ListItems } from "@/features/lists/components/list-page/list-items"
import { getPermissions } from "@/lib/permissions"
import { useSession } from "@/lib/session"
import { useSettings } from "@/lib/settings"

export function ListContent({ listId }: { listId: string }) {
  const { user } = useSession()
  const contentRatings = useDeferredValue(useSettings().contentRatings)
  const { data: list } = useSuspenseQuery(listQueryOptions(listId, contentRatings))
  const canEdit = getPermissions(user)("list.update", {
    userId: list.owner.id,
    visibility: list.visibility,
  })

  return (
    <>
      <ListHeader canEdit={canEdit} list={list} />
      <ListItems isOwner={user.id === list.owner.id} list={list} />
    </>
  )
}
