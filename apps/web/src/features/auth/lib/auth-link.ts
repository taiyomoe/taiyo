/** A link to sign in or up that comes back to `href` afterwards. */
export const authLink = (to: "/auth/sign-in" | "/auth/sign-up", href: string) =>
  ({ to, search: { redirect: href } }) as const
