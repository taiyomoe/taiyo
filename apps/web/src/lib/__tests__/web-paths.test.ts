import { webPaths } from "@taiyomoe/config/web-paths"
import { defaultStringifySearch, linkOptions } from "@tanstack/react-router"
import { describe, expect, it } from "vitest"

const id = "0190f2c8-3b9a-7c4e-9a51-2d8f6b1e4c70"
/** The href the router builds for a link, as `<Link>` would. */
const hrefOf = (link: { to: string; params?: object; search?: object }) => {
  const params = new Map(Object.entries(link.params ?? {}))

  return `${link.to.replaceAll(/\$(\w+)/g, (_, name: string) => encodeURIComponent(String(params.get(name))))}${defaultStringifySearch(link.search ?? {})}`
}

// `linkOptions` fails the type check when a route, a param or a search value does not exist.
describe("webPaths", () => {
  it.each([
    [
      webPaths.media(id, { tab: "comments", comment: id }),
      linkOptions({
        to: "/media/$mediaId",
        params: { mediaId: id },
        search: { tab: "comments", comment: id },
      }),
    ],
    [webPaths.chapter(id), linkOptions({ to: "/chapters/$chapterId", params: { chapterId: id } })],
    [
      webPaths.chapter(id, { comment: id }),
      linkOptions({
        to: "/chapters/$chapterId",
        params: { chapterId: id },
        search: { comment: id },
      }),
    ],
    [webPaths.group(id), linkOptions({ to: "/groups/$groupId", params: { groupId: id } })],
    [
      webPaths.group(id, { tab: "comments", comment: id }),
      linkOptions({
        to: "/groups/$groupId",
        params: { groupId: id },
        search: { tab: "comments", comment: id },
      }),
    ],
    [
      webPaths.user("kaito"),
      linkOptions({ to: "/users/$username", params: { username: "kaito" } }),
    ],
    [
      webPaths.user("kaito", { tab: "comments", comment: id }),
      linkOptions({
        to: "/users/$username",
        params: { username: "kaito" },
        search: { tab: "comments", comment: id },
      }),
    ],
    [
      webPaths.user("kaito", { tab: "achievements" }),
      linkOptions({
        to: "/users/$username",
        params: { username: "kaito" },
        search: { tab: "achievements" },
      }),
    ],
    [webPaths.list(id), linkOptions({ to: "/lists/$listId", params: { listId: id } })],
    [
      webPaths.rankings({ period: "week" }),
      linkOptions({ to: "/rankings", search: { period: "week" } }),
    ],
    [
      webPaths.rankings({ period: "month" }),
      linkOptions({ to: "/rankings", search: { period: "month" } }),
    ],
    [webPaths.notifications(), linkOptions({ to: "/notifications" })],
    [
      webPaths.notifications({ category: "activity" }),
      linkOptions({ to: "/notifications", search: { category: "activity" } }),
    ],
    [
      webPaths.notifications({ category: "moderation" }),
      linkOptions({ to: "/notifications", search: { category: "moderation" } }),
    ],
    [
      webPaths.openNotification(id, webPaths.media(id, { tab: "comments", comment: id })),
      linkOptions({
        to: "/notifications/open",
        search: { id, to: webPaths.media(id, { tab: "comments", comment: id }) },
      }),
    ],
    [webPaths.invitations(), linkOptions({ to: "/dashboard/invitations" })],
  ])("builds %s as the router does", (path, link) => {
    expect(path).toBe(hrefOf(link))
  })
})
