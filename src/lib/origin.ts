/**
 * Reduces a URL to its origin in the form browsers send it, because the API
 * looks up tickers by an exact match. Returns undefined for invalid values.
 */
export function normalizeOrigin(value: string): string | undefined {
  const url = value.trim()

  if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) {
    return undefined
  }

  return new URL(url).origin
}
