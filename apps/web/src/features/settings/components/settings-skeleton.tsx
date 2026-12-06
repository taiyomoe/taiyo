import * as stylex from "@stylexjs/stylex"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@taiyomoe/ui/components/ui/card"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { settingsStyles } from "@/features/settings/components/settings-styles"

const styles = stylex.create({
  // The lines inherit the type of `CardTitle` and `CardDescription`, so the header is as tall as
  // the real title and description and the cards below don't move when the text replaces them.
  title: {
    width: "9rem",
  },
  description: {
    maxWidth: "100%",
    width: "18rem",
  },
  panel: {
    paddingTop: 0,
  },
  media: {
    borderRadius: radius.xl,
    aspectRatio: "3 / 1",
    width: "100%",
  },
  footer: {
    paddingBlock: "1rem",
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: 1,
  },
  // The height of a default `Button`.
  button: {
    borderRadius: radius.full,
    height: { default: "2.25rem", [breakpoints.sm]: "2rem" },
    width: "8rem",
  },
})

/**
 * A `SettingsSection` while its data loads, built from the same card parts so its padding, header
 * and footer match the section that replaces it.
 */
function SettingsSectionSkeleton({
  rows = 1,
  media = false,
  footer = false,
}: {
  rows?: number
  media?: boolean
  footer?: boolean
}) {
  return (
    <Card aria-hidden>
      <CardHeader>
        <CardTitle render={<div />}>
          <Skeleton sx={styles.title} text />
        </CardTitle>
        <CardDescription render={<div />}>
          <Skeleton sx={styles.description} text />
        </CardDescription>
      </CardHeader>
      <CardPanel sx={styles.panel}>
        <div sx={settingsStyles.list}>
          {media ? <Skeleton sx={styles.media} /> : null}
          {Array.from({ length: rows }, (_, index) => (
            <Skeleton key={index} sx={settingsStyles.itemSkeleton} />
          ))}
        </div>
      </CardPanel>
      {footer ? (
        <CardFooter sx={styles.footer}>
          <div sx={settingsStyles.actions}>
            <Skeleton sx={styles.button} />
          </div>
        </CardFooter>
      ) : null}
    </Card>
  )
}

/** A whole settings tab while it loads: one skeleton card per section the tab shows. */
export function SettingsTabSkeleton({
  sections,
}: {
  sections: ReadonlyArray<{ rows?: number; media?: boolean; footer?: boolean }>
}) {
  return (
    <div sx={settingsStyles.stack}>
      {sections.map((section, index) => (
        // oxlint-disable-next-line react/no-array-index-key -- a fixed list that never reorders
        <SettingsSectionSkeleton key={index} {...section} />
      ))}
    </div>
  )
}
