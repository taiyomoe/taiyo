import { describe, expect, it } from "vitest"
import { commentLocation } from "../comment-location"

const COMMENT_ID = "0198f2a4-6b1c-7d3e-9f40-1a2b3c4d5e6f"

describe("commentLocation", () => {
  it("opens the comments tab on pages that have tabs", () => {
    expect(commentLocation({ type: "MEDIA", id: "m1" }, COMMENT_ID)).toEqual({
      to: "/media/$mediaId",
      params: { mediaId: "m1" },
      search: { tab: "comments", comment: COMMENT_ID },
    })
    expect(commentLocation({ type: "GROUP", id: "g1" }, COMMENT_ID)).toEqual({
      to: "/groups/$groupId",
      params: { groupId: "g1" },
      search: { tab: "comments", comment: COMMENT_ID },
    })
    expect(commentLocation({ type: "USER", id: "u1", username: "taiyo" }, COMMENT_ID)).toEqual({
      to: "/users/$username",
      params: { username: "taiyo" },
      search: { tab: "comments", comment: COMMENT_ID },
    })
  })

  it("links chapter comments to the reader, which has no tabs", () => {
    expect(commentLocation({ type: "CHAPTER", id: "c1" }, COMMENT_ID)).toEqual({
      to: "/chapters/$chapterId",
      params: { chapterId: "c1" },
      search: { comment: COMMENT_ID },
    })
  })
})
