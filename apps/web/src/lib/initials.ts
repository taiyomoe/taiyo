// Names are cut by grapheme, what a reader sees as one character: `charAt(0)` keeps half of an
// emoji or of a letter written with a combining mark and shows a replacement box for a name that
// starts with one ("🦊 Fox", a ZWJ family, a flag).
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" })
const graphemesOf = (text: string) => Array.from(graphemes.segment(text), ({ segment }) => segment)

/** The first character of a text as a reader sees it, or "" for an empty text. */
export const firstGrapheme = (text: string) =>
  graphemes.segment(text.trim()).containing(0)?.segment ?? ""

/** The first character of a name, upper-cased, to stand in for a missing picture. */
export const initialOf = (name: string) => firstGrapheme(name).toUpperCase() || "?"

/**
 * Up to two initials: the first characters of the first two words, or the first two of one word.
 * `wordsOnly` keeps a single character for a one-word name. Punctuation is skipped, and a name
 * made of nothing else (an emoji alone) falls back to its first character.
 */
export const initialsOf = (name: string, { wordsOnly = false }: { wordsOnly?: boolean } = {}) => {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}\p{M}]/gu, ""))
    .filter((word) => word !== "")

  if (words.length === 0) {
    return initialOf(name)
  }

  const letters =
    words.length === 1 && !wordsOnly
      ? graphemesOf(words[0] ?? "").slice(0, 2)
      : words.map((word) => firstGrapheme(word))

  return letters.slice(0, 2).join("").toUpperCase()
}
