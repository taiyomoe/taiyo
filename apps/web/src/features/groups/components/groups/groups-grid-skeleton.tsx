import * as stylex from "@stylexjs/stylex"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { range } from "remeda"
import { GROUPS_PER_PAGE } from "@/features/groups/api/groups"
import { groupsStyles } from "@/features/groups/components/groups/groups-styles"

const styles = stylex.create({
  // The card's own box: a 2.5rem avatar inside 0.875rem of padding and a 1px border, with the
  // card's corner. The 4.25rem block was 2px short, and half a page of them left the footer to
  // jump down when the second half of the cards arrived.
  skeleton: {
    borderRadius: `calc(${radius.md} + 0.875rem + 1px)`,
    height: "calc(2.5rem + 2 * 0.875rem + 2px)",
  },
})

export function GroupsGridSkeleton() {
  return (
    <div sx={groupsStyles.grid}>
      {range(0, GROUPS_PER_PAGE).map((index) => (
        <Skeleton key={index} sx={styles.skeleton} />
      ))}
    </div>
  )
}
