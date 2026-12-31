import type { Role } from "../constants"
import type { Generated, Timestamp } from "../types"
import type { SavedUserSettings } from "../user-settings"

export type User = {
  id: Generated<string>
  createdAt: Generated<Timestamp>
  updatedAt: Generated<Timestamp>
  name: string
  email: string | null
  normalizedEmail: string | null
  emailVerified: boolean
  username: string
  displayUsername: string
  image: string | null
  role: Generated<Role>
  banned: boolean | null
  banReason: string | null
  banExpires: Timestamp | null
  settings: Generated<SavedUserSettings>
  readerSettings: Record<string, unknown> | null
  nameEffect: string | null
  twoFactorEnabled: Generated<boolean>
  avatarBorder: string | null
}
