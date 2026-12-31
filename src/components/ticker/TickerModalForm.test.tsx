import { screen } from '@testing-library/react'
import { renderWithProviders, setMockToken, userToken } from '../../tests/utils'
import TickerModalForm from './TickerModalForm'

describe('TickerModalForm', () => {
  beforeEach(() => {
    setMockToken(userToken)
    fetchMock.resetMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([
    { name: 'fill a small screen', matches: true },
    { name: 'not fill a large screen', matches: false },
  ])('should $name', ({ matches }) => {
    vi.stubGlobal('matchMedia', () => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }))
    renderWithProviders(<TickerModalForm onClose={vi.fn()} open />)

    expect(screen.getByRole('dialog').classList.contains('MuiDialog-paperFullScreen')).toBe(matches)
  })
})
