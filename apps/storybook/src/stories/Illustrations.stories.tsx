import * as stylex from "@stylexjs/stylex"
import * as illustrations from "@taiyomoe/ui/components/illustrations"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"
import preview from "@/storybook/preview"

const styles = stylex.create({
  grid: {
    padding: "1.5rem",
    gap: "1rem",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(15rem, 1fr))",
    width: "100%",
  },
  tile: {
    padding: "1.25rem",
    borderColor: colors.border,
    borderRadius: "1rem",
    borderStyle: "solid",
    borderWidth: 1,
    gap: "1rem",
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    flexDirection: "column",
    fontSize: "0.75rem",
    justifyContent: "space-between",
  },
  art: {
    alignItems: "center",
    display: "flex",
    flexGrow: 1,
  },
})
const meta = preview.meta({
  title: "UI/Illustrations",
  parameters: { layout: "fullscreen" },
})

export const Gallery = meta.story({
  render: () => (
    <div sx={styles.grid}>
      {Object.entries(illustrations).map(([name, Illustration]) => (
        <div key={name} sx={styles.tile}>
          <div sx={styles.art}>
            <Illustration />
          </div>
          {name.replace("Illustration", "")}
        </div>
      ))}
    </div>
  ),
})
