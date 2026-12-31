import { SignpostIllustration, UnpluggedIllustration } from "@taiyomoe/ui/components/illustrations"
import { Button } from "@taiyomoe/ui/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@taiyomoe/ui/components/ui/empty"
import { Link } from "@tanstack/react-router"
import { isNotFoundError } from "@/components/boundaries/not-found-page"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

export const isListNotFoundError = (error: unknown) => isNotFoundError(error, "LIST_NOT_FOUND")

function ListErrorState({ error, notFound }: { error: unknown; notFound: boolean }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia>{notFound ? <SignpostIllustration /> : <UnpluggedIllustration />}</EmptyMedia>
        <EmptyTitle>{notFound ? m.list_not_found_title() : m.error_heading()}</EmptyTitle>
        <EmptyDescription>
          {notFound ? m.list_not_found_description() : getErrorMessage(error)}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link to="/lists" />} size="sm" variant="outline">
          {m.list_back()}
        </Button>
      </EmptyContent>
    </Empty>
  )
}

export function ListError({ error }: { error: unknown }) {
  return <ListErrorState error={error} notFound={isListNotFoundError(error)} />
}
