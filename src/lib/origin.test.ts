import { normalizeOrigin } from './origin'

describe('normalizeOrigin', () => {
  it.each([
    ['https://example.org', 'https://example.org'],
    ['https://example.org/', 'https://example.org'],
    [' https://example.org ', 'https://example.org'],
    ['https://example.org/path?query#hash', 'https://example.org'],
    ['HTTPS://Example.ORG', 'https://example.org'],
    ['https://example.org:443', 'https://example.org'],
    ['http://localhost:3000/', 'http://localhost:3000'],
  ])('should normalize "%s"', (value, expected) => {
    expect(normalizeOrigin(value)).toBe(expected)
  })

  it.each(['', 'example.org', 'localhost:3000', 'https://', 'https:example.org', 'ftp://example.org', 'https://exa mple.org'])('should reject "%s"', value => {
    expect(normalizeOrigin(value)).toBeUndefined()
  })
})
