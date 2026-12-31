import { describe, expect, it, vi } from "vitest"

vi.hoisted(() => {
  process.env.S3_PUBLIC_URL = "https://images.example.com/bucket/"
})

const keys = await import("../keys")

describe("object keys", () => {
  it("keeps the layout the bucket already holds", () => {
    expect(keys.getMediaPrefix("m")).toBe("medias/m/")
    expect(keys.getCoverKey("m", "c", "jpg")).toBe("medias/m/covers/c.jpg")
    expect(keys.getBannerKey("m", "b", "gif")).toBe("medias/m/banners/b.gif")
    expect(keys.getChapterPagesPrefix("m", "c")).toBe("medias/m/chapters/c/")
    expect(keys.getChapterPageKey("m", "c", "p")).toBe("medias/m/chapters/c/p.jpg")
    expect(keys.getStagingPageKey("c", "u", 3)).toBe("staging/chapters/c/u/3")
    expect(keys.getStaffImageKey("s", "i", "jpg")).toBe("staffs/s/i.jpg")
    expect(keys.getAvatarKey("u", "i", "gif")).toBe("users/u/avatars/i.gif")
    expect(keys.getProfileBannerKey("u", "i", "jpg")).toBe("users/u/banners/i.jpg")
    expect(keys.getGroupPrefix("g")).toBe("groups/g/")
    expect(keys.getGroupLogoKey("g", "i", "jpg")).toBe("groups/g/logos/i.jpg")
    expect(keys.getGroupBannerKey("g", "i", "jpg")).toBe("groups/g/banners/i.jpg")
    expect(keys.getCommentImageKey("i")).toBe("comment-images/i.webp")
  })

  it("keeps every staged upload under the prefix the store expires", () => {
    expect(keys.getStagingPageKey("c", "u", 0).startsWith(keys.STAGING_PREFIX)).toBe(true)
  })

  it("builds public URLs without doubling the slash", () => {
    expect(keys.getCoverUrl("m", "c", "jpg")).toBe(
      "https://images.example.com/bucket/medias/m/covers/c.jpg",
    )
  })
})

describe("getOwnedAvatarKey", () => {
  it("reads the key back out of an uploaded avatar's URL", () => {
    const key = keys.getAvatarKey("u", "i", "jpg")

    expect(keys.getOwnedAvatarKey("u", keys.getPublicImageUrl(key))).toBe(key)
  })

  it("ignores an avatar from a sign-in provider", () => {
    expect(keys.getOwnedAvatarKey("u", "https://cdn.discordapp.com/avatars/1/a.png")).toBeNull()
  })

  it("ignores another user's avatar and other images of the user", () => {
    expect(
      keys.getOwnedAvatarKey("u", keys.getPublicImageUrl(keys.getAvatarKey("v", "i", "jpg"))),
    ).toBeNull()
    expect(
      keys.getOwnedAvatarKey(
        "u",
        keys.getPublicImageUrl(keys.getProfileBannerKey("u", "i", "jpg")),
      ),
    ).toBeNull()
  })

  it("ignores a missing image", () => {
    expect(keys.getOwnedAvatarKey("u", null)).toBeNull()
  })
})
