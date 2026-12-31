import type { CosmeticKind } from "@taiyomoe/db/cosmetics"
import type { Sx } from "@taiyomoe/ui/styles/sx"
import * as stylex from "@stylexjs/stylex"
import { Avatar, AvatarFallback, AvatarImage } from "@taiyomoe/ui/components/ui/avatar"
import { colors, media } from "@taiyomoe/ui/styles/tokens.stylex"
import { AvatarBorder } from "@/components/avatar-border/avatar-border"
import { UserName } from "@/components/user-name/user-name"
import { shopStage } from "@/features/shop/lib/shop.stylex"
import { TitleBadge } from "@/features/users/components/profile/title-badge"
import { initialOf } from "@/lib/initials"

export type ShopViewer = { id: string; displayUsername: string; image: string | null }

const styles = stylex.create({
  avatar: (size: string) => ({
    boxShadow: `0 8px 24px -10px color-mix(in srgb, ${colors.shadow} 80%, transparent)`,
    height: size,
    width: size,
  }),
  fallback: (size: string) => ({
    backgroundColor: shopStage.item,
    backgroundImage: `linear-gradient(160deg, ${shopStage.itemLight}, ${shopStage.itemDark})`,
    color: media.foreground,
    fontSize: `calc(${size} * 0.38)`,
    fontWeight: 650,
  }),
  name: (size: string) => ({
    overflow: "hidden",
    fontSize: `calc(${size} * 0.32)`,
    fontWeight: 700,
    letterSpacing: "-0.01em",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: "100%",
  }),
})

export function ItemPreview({
  kind,
  itemKey,
  viewer,
  size = "4.5rem",
  sx,
}: {
  kind: CosmeticKind
  itemKey: string
  viewer: ShopViewer
  size?: string
  sx?: Sx
}) {
  if (kind === "AVATAR_BORDER") {
    return (
      <AvatarBorder border={itemKey}>
        <Avatar sx={[styles.avatar(size), sx]}>
          {viewer.image === null || viewer.image === "" ? null : (
            <AvatarImage alt="" src={viewer.image} />
          )}
          <AvatarFallback sx={styles.fallback(size)}>
            {initialOf(viewer.displayUsername)}
          </AvatarFallback>
        </Avatar>
      </AvatarBorder>
    )
  }

  if (kind === "NAME_EFFECT") {
    return <UserName effect={itemKey} name={viewer.displayUsername} sx={[styles.name(size), sx]} />
  }

  return <TitleBadge sx={sx} title={itemKey} />
}
