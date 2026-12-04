import { bannerTones } from "@/features/users/lib/banner-tones.stylex"

const TONES = [
  bannerTones.amber,
  bannerTones.rose,
  bannerTones.violet,
  bannerTones.sky,
  bannerTones.emerald,
]

export function bannerPlaceholder(userId: string) {
  const first = Number.parseInt(userId.slice(0, 2), 16) % TONES.length
  const second = (first + 2) % TONES.length

  return `radial-gradient(120% 140% at 15% 0%, color-mix(in srgb, ${TONES[first]} 33%, transparent), transparent 60%), radial-gradient(120% 140% at 90% 100%, color-mix(in srgb, ${TONES[second]} 33%, transparent), transparent 60%)`
}
