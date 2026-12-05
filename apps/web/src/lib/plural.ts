import { getLocale } from "@/paraglide/runtime"

/**
 * Whether a count takes the singular form in the reader's language, for labels shown next to a
 * number they don't contain ("0 abonné", "1 follower"). French and Portuguese put 0 in the
 * singular, so `count === 1` is only right in English.
 */
export const isSingular = (count: number) =>
  new Intl.PluralRules(getLocale()).select(count) === "one"
