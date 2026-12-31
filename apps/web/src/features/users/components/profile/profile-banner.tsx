import * as stylex from "@stylexjs/stylex"
import { Image } from "@taiyomoe/ui/components/icons"
import {
  breakpoints,
  colors,
  consts,
  media,
  motion,
  radius,
} from "@taiyomoe/ui/styles/tokens.stylex"
import type { UserProfile } from "@/features/users/api/profile"
import { navbarBleed } from "@/components/shell/navbar-bleed"
import { ProfileImageMenu } from "@/features/users/components/profile/profile-image-menu"
import { useProfileImageUpload } from "@/features/users/components/profile/use-profile-image-upload"
import { bannerPlaceholder } from "@/features/users/lib/banner-placeholder"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  banner: {
    overflow: "hidden",
    aspectRatio: "3 / 1",
    backgroundColor: colors.muted,
    position: "relative",
    maxHeight: "18rem",
    width: "100%",
  },
  image: {
    inset: 0,
    objectFit: "cover",
    position: "absolute",
    height: "100%",
    width: "100%",
  },
  placeholder: {
    inset: 0,
    position: "absolute",
  },
  shade: {
    inset: 0,
    backgroundImage: `linear-gradient(to bottom, transparent 60%, color-mix(in srgb, ${colors.background} 45%, transparent))`,
    pointerEvents: "none",
    position: "absolute",
  },
  change: {
    borderRadius: radius.full,
    borderStyle: "none",
    gap: "0.5rem",
    paddingBlock: "0.5rem",
    paddingInline: "0.875rem",
    alignItems: "center",
    backdropFilter: "blur(12px) saturate(140%)",
    backgroundColor: { default: media.scrim, ":hover": media.scrimStrong },
    color: media.foreground,
    cursor: "pointer",
    display: "inline-flex",
    fontSize: "0.8125rem",
    fontWeight: 600,
    opacity: {
      default: 0,
      [stylex.when.ancestor(":focus-within")]: 1,
      [stylex.when.ancestor(":hover")]: 1,
      [consts.pointerCoarse]: 1,
      ":is([data-popup-open])": 1,
    },
    outlineColor: colors.highlight,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    position: "absolute",
    transform: {
      default: "translateY(-4px)",
      [stylex.when.ancestor(":focus-within")]: "none",
      [stylex.when.ancestor(":hover")]: "none",
      [consts.pointerCoarse]: "none",
      ":is([data-popup-open])": "none",
    },
    transitionDuration: motion.enter,
    transitionProperty: "opacity, transform, background-color",
    transitionTimingFunction: motion.easeOut,
    right: { default: "1rem", [breakpoints.md]: "2rem" },
    top: "calc(var(--navbar-height) + 1rem)",
  },
})

export function ProfileBanner({ profile, isOwner }: { profile: UserProfile; isOwner: boolean }) {
  return (
    <div sx={[styles.banner, navbarBleed.banner, stylex.defaultMarker()]}>
      {profile.bannerUrl === null ? (
        <div
          aria-hidden
          style={{
            backgroundImage: bannerPlaceholder(profile.id),
          }}
          sx={styles.placeholder}
        />
      ) : (
        <img
          alt=""
          decoding="async"
          draggable={false}
          fetchPriority="high"
          src={profile.bannerUrl}
          sx={styles.image}
        />
      )}
      <div aria-hidden sx={styles.shade} />
      <div aria-hidden sx={navbarBleed.scrim} />
      {isOwner ? <BannerControls profile={profile} /> : null}
    </div>
  )
}

function BannerControls({ profile }: { profile: UserProfile }) {
  const upload = useProfileImageUpload(profile, "banner")

  return (
    <>
      <ProfileImageMenu
        hasImage={profile.bannerUrl !== null}
        label={m.profile_change_banner()}
        onPick={upload.pick}
        onRemove={upload.remove}
        removeLabel={m.profile_remove_banner()}
        sx={styles.change}
      >
        <Image size={16} />
        {m.profile_change_banner()}
      </ProfileImageMenu>
      {upload.element}
    </>
  )
}
