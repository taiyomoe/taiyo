import * as stylex from "@stylexjs/stylex"
import {
  Dashboard,
  Eye,
  Logout,
  Monitor,
  Moon,
  Settings,
  Sparkles,
  Sun,
  User,
} from "@taiyomoe/ui/components/icons"
import { Avatar, AvatarFallback, AvatarImage } from "@taiyomoe/ui/components/ui/avatar"
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "@taiyomoe/ui/components/ui/menu"
import { breakpoints, colors, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useMutation } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { use } from "react"
import { filter, isTruthy, join, map, pipe, take } from "remeda"
import type { Session } from "@/lib/session"
import { AvatarBorder } from "@/components/avatar-border/avatar-border"
import { Flag } from "@/components/flags/flags"
import { canOpenDashboard } from "@/features/dashboard/lib/dashboard"
import { ContentFilterItems } from "@/features/settings/components/content-filter"
import { useAuthActions } from "@/hooks/use-auth-actions"
import { firstGrapheme } from "@/lib/initials"
import { ThemeContext } from "@/lib/theme"
import { m } from "@/paraglide/messages"
import { type Locale, getLocale, setLocale } from "@/paraglide/runtime"

const THEMES = [
  { value: "light", label: m.shell_theme_light, icon: Sun },
  { value: "dark", label: m.shell_theme_dark, icon: Moon },
  { value: "system", label: m.shell_theme_system, icon: Monitor },
] as const
const LANGUAGES = [
  { value: "en", label: "English", flag: "US" },
  { value: "pt-BR", label: "Português (Brasil)", flag: "BR" },
  { value: "fr", label: "Français", flag: "FR" },
] as const satisfies ReadonlyArray<{ value: Locale; label: string; flag: unknown }>
const styles = stylex.create({
  trigger: {
    padding: 0,
    borderRadius: radius.full,
    borderStyle: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    display: "inline-flex",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: 2,
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: motion.press,
    transitionProperty: "transform",
    transitionTimingFunction: motion.easeOut,
  },
  avatar: {
    fontSize: "0.8125rem",
    fontWeight: 600,
    height: { default: "2.75rem", [breakpoints.sm]: "2.5rem" },
    width: { default: "2.75rem", [breakpoints.sm]: "2.5rem" },
  },
  fallback: {
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
  },
  popup: {
    minWidth: "14rem",
  },
  subPopup: {
    minWidth: "10rem",
  },
  contentFilterPopup: {
    minWidth: "12.5rem",
  },
  radioLabel: {
    gap: "0.625rem",
    alignItems: "center",
    display: "flex",
  },
})

export function UserMenu({ user }: { user: Session["user"] }) {
  const auth = useAuthActions()
  const theme = use(ThemeContext)
  const signOut = useMutation({
    mutationFn: () => auth.signOut(),
  })
  const locale = getLocale()
  const localeFlag = LANGUAGES.find(({ value }) => value === locale)?.flag ?? "US"
  const ThemeIcon = THEMES.find(({ value }) => value === theme.preference)?.icon ?? Moon

  return (
    <Menu>
      <MenuTrigger aria-label={m.shell_user_menu()} sx={styles.trigger}>
        <AvatarBorder border={user.avatarBorder}>
          <Avatar sx={styles.avatar}>
            {user.image !== undefined && user.image !== null && user.image !== "" ? (
              <AvatarImage alt="" src={user.image} />
            ) : null}
            <AvatarFallback sx={styles.fallback}>
              {pipe(
                user.name.split(/\s+/),
                filter(isTruthy),
                take(2),
                map((part) => firstGrapheme(part).toUpperCase()),
                join(""),
              )}
            </AvatarFallback>
          </Avatar>
        </AvatarBorder>
      </MenuTrigger>
      <MenuPopup align="end" sideOffset={8} sx={styles.popup}>
        {typeof user.username === "string" && user.username !== "" ? (
          <MenuItem render={<Link params={{ username: user.username }} to="/users/$username" />}>
            <User />
            {m.shell_my_profile()}
          </MenuItem>
        ) : null}
        <MenuItem render={<Link to="/settings" />}>
          <Settings />
          {m.user_settings_title()}
        </MenuItem>
        {canOpenDashboard(user) ? (
          <MenuItem render={<Link to="/dashboard" />}>
            <Dashboard />
            {m.dashboard_name()}
          </MenuItem>
        ) : null}
        <MenuItem render={<Link to="/changelog" />}>
          <Sparkles />
          {m.shell_whats_new()}
        </MenuItem>
        <MenuSeparator />
        <MenuSub>
          <MenuSubTrigger>
            <ThemeIcon />
            {m.shell_theme()}
          </MenuSubTrigger>
          <MenuSubPopup sx={styles.subPopup}>
            <MenuRadioGroup onValueChange={theme.setPreference} value={theme.preference}>
              {THEMES.map(({ value, label, icon: Icon }) => (
                <MenuRadioItem closeOnClick={false} key={value} value={value}>
                  <span sx={styles.radioLabel}>
                    <Icon />
                    {label()}
                  </span>
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuSubPopup>
        </MenuSub>
        <MenuSub>
          <MenuSubTrigger>
            <Eye />
            {m.content_filter()}
          </MenuSubTrigger>
          <MenuSubPopup sx={styles.contentFilterPopup}>
            <ContentFilterItems />
          </MenuSubPopup>
        </MenuSub>
        <MenuSub>
          <MenuSubTrigger>
            <Flag country={localeFlag} />
            {m.shell_language()}
          </MenuSubTrigger>
          <MenuSubPopup sx={styles.subPopup}>
            <MenuRadioGroup
              onValueChange={(value: Locale) => {
                void setLocale(value)
              }}
              value={locale}
            >
              {LANGUAGES.map(({ value, label, flag }) => (
                <MenuRadioItem key={value} lang={value} value={value}>
                  <span sx={styles.radioLabel}>
                    <Flag country={flag} />
                    {label}
                  </span>
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuSubPopup>
        </MenuSub>
        <MenuSeparator />
        <MenuItem
          disabled={signOut.isPending}
          onClick={() => {
            signOut.mutate()
          }}
          variant="destructive"
        >
          <Logout />
          {m.home_sign_out()}
        </MenuItem>
      </MenuPopup>
    </Menu>
  )
}
