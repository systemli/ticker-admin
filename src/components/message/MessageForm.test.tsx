import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Ticker } from '../../api/Ticker'
import { renderWithProviders, setMockToken, userToken } from '../../tests/utils'
import { Emoji } from './Emoji'
import MessageForm from './MessageForm'

vi.mock('./EmojiPicker', () => ({
  default: ({ onChange }: { onChange: (emoji: Emoji) => void }) => (
    <button onClick={() => onChange({ native: '😀' })} type="button">
      Emoji
    </button>
  ),
}))

describe('MessageForm', () => {
  beforeEach(() => {
    setMockToken(userToken)
    fetchMock.resetMocks()
  })

  const component = (ticker: Ticker) => {
    return <MessageForm ticker={ticker} />
  }

  const ticker = (active: boolean) => {
    return {
      id: 1,
      title: 'ticker',
      active: active,
      bluesky: { active: false, replyRestriction: '' },
      mastodon: { active: false },
      telegram: { active: false },
      location: { lat: 0, lon: 0 },
    } as Ticker
  }

  it('should render the component', async () => {
    renderWithProviders(component(ticker(true)))

    expect(screen.getByText('0/4096')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(screen.getByText('The message is required.')).toBeInTheDocument()

    await userEvent.type(screen.getByRole('textbox'), 'Hello, World!')
    expect(screen.getByText('13/4096')).toBeInTheDocument()

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'success' }))

    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/tickers/1/messages', {
      body: JSON.stringify({
        text: 'Hello, World!',
        attachments: [],
      }),
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${userToken}`,
        'Content-Type': 'application/json',
      },
      method: 'post',
      signal: expect.any(AbortSignal),
    })
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''))
  })

  it.each([
    { name: 'the API returns an error', body: JSON.stringify({ status: 'error', error: { code: 1000, message: 'error' } }), status: 400 },
    { name: 'a proxy returns an error', body: '<html>Bad Gateway</html>', status: 502 },
  ])('should keep the text when $name', async ({ body, status }) => {
    renderWithProviders(component(ticker(true)))

    fetchMock.mockResponseOnce(body, { status })
    await userEvent.type(screen.getByRole('textbox'), 'Hello, World!')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText(/Could not confirm that the message was sent/)).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveValue('Hello, World!')

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'success' }))
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''))
    expect(screen.queryByText(/Could not confirm that the message was sent/)).not.toBeInTheDocument()
  })

  it('should show that the message is being sent', async () => {
    renderWithProviders(component(ticker(true)))

    let respond: (body: string) => void = () => {}
    fetchMock.mockResponseOnce(() => new Promise(resolve => (respond = resolve)))
    await userEvent.type(screen.getByRole('textbox'), 'Hello, World!')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(screen.getByRole('button', { name: /Sending/ })).toBeDisabled()
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly')

    respond(JSON.stringify({ status: 'success' }))
    expect(await screen.findByRole('button', { name: 'Send' })).toBeEnabled()
    expect(screen.getByRole('textbox')).not.toHaveAttribute('readonly')
  })

  it.each([
    { name: 'at the start', start: 0, end: 0, expected: '😀 Hello World', cursor: 3 },
    { name: 'at the cursor without doubling the space', start: 5, end: 5, expected: 'Hello😀 World', cursor: 7 },
    { name: 'instead of the selection', start: 6, end: 11, expected: 'Hello 😀 ', cursor: 9 },
    { name: 'at the end', start: 11, end: 11, expected: 'Hello World😀 ', cursor: 14 },
  ])('should insert the emoji $name', async ({ start, end, expected, cursor }) => {
    renderWithProviders(component(ticker(true)))

    const textarea = screen.getByRole<HTMLTextAreaElement>('textbox')
    await userEvent.type(textarea, 'Hello World')
    textarea.setSelectionRange(start, end)
    await userEvent.click(screen.getByRole('button', { name: 'Emoji' }))

    expect(textarea).toHaveValue(expected)
    expect(textarea.selectionStart).toBe(cursor)
    expect(textarea.selectionEnd).toBe(cursor)
    expect(textarea).toHaveFocus()
    expect(screen.getByText(`${expected.length}/4096`)).toBeInTheDocument()
  })

  it('should render the component when ticker is inactive', async () => {
    renderWithProviders(component(ticker(false)))

    expect(screen.getByRole('textbox')).toBeDisabled()
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', "You can't post messages to inactive tickers.")
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  it('should render the correct message length for Mastodon', async () => {
    const t = ticker(true)
    t.mastodon.active = true

    renderWithProviders(component(t))

    expect(screen.getByText('0/500')).toBeInTheDocument()
  })

  it('should render the correct message length for Bluesky', async () => {
    const t = ticker(true)
    t.bluesky.active = true

    renderWithProviders(component(t))

    expect(screen.getByText('0/300')).toBeInTheDocument()
  })
})
