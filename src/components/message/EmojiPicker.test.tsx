import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../tests/utils'
import { Emoji } from './Emoji'
import EmojiPicker from './EmojiPicker'

vi.mock('@emoji-mart/react', () => ({
  default: ({ dynamicWidth, onEmojiSelect }: { dynamicWidth?: boolean; onEmojiSelect: (emoji: Emoji) => void }) => (
    <button data-testid={dynamicWidth ? 'mobile-picker' : 'desktop-picker'} onClick={() => onEmojiSelect({ native: '😀' })} />
  ),
}))

describe('EmojiPicker', () => {
  const onChange = vi.fn()

  const mockSmallScreen = (matches: boolean) => {
    vi.stubGlobal('matchMedia', () => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }))
  }

  beforeEach(() => {
    onChange.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('should render with aria-label', () => {
    renderWithProviders(<EmojiPicker disabled={false} onChange={onChange} />)

    expect(screen.getByRole('button', { name: 'Emoji' })).toBeInTheDocument()
  })

  it('should render disabled', () => {
    renderWithProviders(<EmojiPicker disabled={true} onChange={onChange} />)

    expect(screen.getByRole('button', { name: 'Emoji' })).toHaveAttribute('aria-disabled', 'true')
  })

  it.each([
    { smallScreen: true, picker: 'mobile-picker' },
    { smallScreen: false, picker: 'desktop-picker' },
  ])('should select an emoji and close the $picker', async ({ smallScreen, picker }) => {
    mockSmallScreen(smallScreen)
    renderWithProviders(<EmojiPicker disabled={false} onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: 'Emoji' }))
    await userEvent.click(screen.getByTestId(picker))

    expect(onChange).toHaveBeenCalledWith({ native: '😀' })
    await waitFor(() => expect(screen.queryByTestId(picker)).not.toBeInTheDocument())
  })

  it('should let onChange move the focus out of the mobile picker', async () => {
    mockSmallScreen(true)
    onChange.mockImplementation(() => screen.getByLabelText('Message').focus())
    renderWithProviders(
      <>
        <textarea aria-label="Message" />
        <EmojiPicker disabled={false} onChange={onChange} />
      </>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Emoji' }))
    await userEvent.click(screen.getByTestId('mobile-picker'))
    await waitFor(() => expect(screen.queryByTestId('mobile-picker')).not.toBeInTheDocument())

    expect(screen.getByLabelText('Message')).toHaveFocus()
  })
})
