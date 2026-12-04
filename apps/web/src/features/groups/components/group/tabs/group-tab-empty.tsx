import type { Illustration } from "@taiyomoe/ui/components/illustrations"
import * as stylex from "@stylexjs/stylex"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@taiyomoe/ui/components/ui/empty"

const styles = stylex.create({
  empty: {
    paddingBlock: "2.5rem",
  },
})

export function GroupTabEmpty({
  illustration: Art,
  children,
}: {
  illustration: Illustration
  children: string
}) {
  return (
    <Empty sx={styles.empty}>
      <EmptyHeader>
        <EmptyMedia>
          <Art />
        </EmptyMedia>
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
