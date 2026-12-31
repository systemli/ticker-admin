import { screen, waitFor } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { Message } from '../../api/Message'
import { renderWithProviders, setMockToken, userToken } from '../../tests/utils'
import MessageModalDelete from './MessageModalDelete'

describe('MessageModalDelete', () => {
  beforeEach(() => {
    setMockToken(userToken)
    fetchMock.resetMocks()
  })

  const onClose = vi.fn()

  const component = (open: boolean) => {
    const message: Message = { id: 1, ticker: 1, text: 'Hello', createdAt: '' }

    return <MessageModalDelete message={message} onClose={onClose} open={open} />
  }

  it('should render the modal', async () => {
    renderWithProviders(component(true))

    expect(screen.getByText('Delete Message')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2)
  })

  it('should close the modal', async () => {
    renderWithProviders(component(true))

    await userEvent.click(screen.getAllByRole('button', { name: 'Close' })[1])
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('should delete the message', async () => {
    renderWithProviders(component(true))

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'success' }))

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith('/api/admin/tickers/1/messages/1', {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${userToken}`,
        'Content-Type': 'application/json',
      },
      method: 'delete',
    })
  })

  it('should not send a second request while deleting', async () => {
    renderWithProviders(component(true))

    let respond: (body: string) => void = () => {}
    fetchMock.mockResponseOnce(() => new Promise(resolve => (respond = resolve)))

    const button = screen.getByRole('button', { name: 'Delete' })
    await userEvent.dblClick(button)

    expect(button).toBeDisabled()
    expect(fetch).toHaveBeenCalledTimes(1)

    respond(JSON.stringify({ status: 'error' }))
    await waitFor(() => expect(button).toBeEnabled())
  })

  it('should fail when response is not success', async () => {
    renderWithProviders(component(true))

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'error' }))

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('should fail when request fails', async () => {
    renderWithProviders(component(true))

    fetchMock.mockRejectOnce()

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
