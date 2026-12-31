import type { Sx } from "@taiyomoe/ui/styles/sx"
import * as stylex from "@stylexjs/stylex"
import { Avatar, AvatarFallback, AvatarImage } from "@taiyomoe/ui/components/ui/avatar"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"
import type { LatestChapter } from "@/features/chapters/api/chapters"
import { AvatarBorder } from "@/components/avatar-border/avatar-border"
import { getDisplayName, UserLink } from "@/components/user-name/user-link"
import { initialOf } from "@/lib/initials"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  uploader: {
    gap: "0.5rem",
    alignItems: "center",
    color: `color-mix(in srgb, ${colors.foreground} 82%, transparent)`,
    display: "flex",
    fontSize: "0.8125rem",
    fontWeight: 500,
    minWidth: 0,
  },
  avatar: {
    fontSize: "0.625rem",
    fontWeight: 700,
    height: "1.375rem",
    width: "1.375rem",
  },
  avatarFallback: {
    backgroundColor: `color-mix(in srgb, ${colors.primary} 22%, ${colors.card})`,
    color: `color-mix(in srgb, ${colors.primary} 70%, ${colors.foreground})`,
  },
  uploaderName: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
})

export function Uploader({
  uploader,
  title = m.chapter_uploaded_by({ name: getDisplayName(uploader) }),
  sx,
}: {
  uploader: LatestChapter["uploader"]
  /** What the user did, shown on hover; uploading by default. */
  title?: string
  sx?: Sx
}) {
  return (
    <span sx={[styles.uploader, sx]} title={title}>
      <AvatarBorder border={uploader.avatarBorder}>
        <Avatar sx={styles.avatar}>
          {uploader.image === null ? null : <AvatarImage alt="" src={uploader.image} />}
          <AvatarFallback sx={styles.avatarFallback}>
            {initialOf(getDisplayName(uploader))}
          </AvatarFallback>
        </Avatar>
      </AvatarBorder>
      <UserLink sx={styles.uploaderName} user={uploader} />
    </span>
  )
}
