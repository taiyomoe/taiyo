import { z } from "zod"
import { CONTENT_RATINGS, LANGUAGES, LATEST_UPDATES_LAYOUTS } from "./constants"

const toggle = (description: string) =>
  z.boolean().meta({ description, example: true }).default(true).catch(true)

/**
 * The settings saved in `users.settings`. Only the settings a user changed are saved: parsing
 * fills in the defaults, and a saved value that is no longer valid reads as its default.
 */
export const userSettingsSchema = z.object({
  contentRating: z
    .enum(CONTENT_RATINGS)
    .array()
    .min(1)
    .transform((ratings) => CONTENT_RATINGS.filter((rating) => ratings.includes(rating)))
    .meta({
      description: "The content ratings to show, at least one.",
      example: ["NORMAL", "SUGGESTIVE"],
    })
    .default(["NORMAL", "SUGGESTIVE"])
    .catch(["NORMAL", "SUGGESTIVE"]),
  preferredTitles: z
    .enum(LANGUAGES)
    .meta({
      description: "The language in which titles are shown when available.",
      example: "en",
    })
    .default("en")
    .catch("en"),
  showFollowing: toggle("Whether others can see who you follow."),
  showLibrary: toggle("Whether others can see your library and reading stats."),
  homeLayout: z
    .enum(["ROWS", "COLUMNS"])
    .meta({ description: "How the home page is laid out.", example: "ROWS" })
    .default("ROWS")
    .catch("ROWS"),
  latestUpdatesLayout: z
    .enum(LATEST_UPDATES_LAYOUTS)
    .meta({ description: "How the latest updates are laid out.", example: "LIST" })
    .default("LIST")
    .catch("LIST"),
  notifyChapters: toggle(
    "Whether new chapters of the media in your library and of the groups you follow notify you.",
  ),
  notifyReplies: toggle("Whether replies to your comments notify you."),
  notifyLikes: toggle("Whether upvotes on your comments notify you, gathered per comment."),
  notifyFollows: toggle("Whether new followers notify you, gathered together."),
  pushLibraryChapters: toggle(
    "Whether new chapters of the media in your library are pushed to your devices.",
  ),
  pushGroupChapters: toggle(
    "Whether new chapters of the groups you follow are pushed to your devices.",
  ),
  pushReplies: toggle("Whether replies to your comments are pushed to your devices."),
  pushLikes: toggle("Whether upvotes on your comments are pushed to your devices."),
  pushFollows: toggle("Whether new followers are pushed to your devices."),
})

/** Every user setting, defaults filled in. */
export type UserSettings = z.output<typeof userSettingsSchema>

/** The user settings as saved: only the ones the user changed. */
export type SavedUserSettings = z.input<typeof userSettingsSchema>

export const DEFAULT_USER_SETTINGS: UserSettings = userSettingsSchema.parse({})
