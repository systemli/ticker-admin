import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Ticker, TickerWebsite } from '../../api/Ticker'
import { renderWithProviders, setMockToken, userToken } from '../../tests/utils'
import Notification from '../Notification'
import WebsiteForm from './WebsiteForm'

describe('WebsiteForm', () => {
  beforeEach(() => {
    setMockToken(userToken)
    fetchMock.resetMocks()
    callback.mockClear()
  })

  const callback = vi.fn()

  const component = ({ websites }: { websites: Array<TickerWebsite> }) => {
    return (
      <>
        <WebsiteForm
          ticker={
            {
              id: 1,
              websites: websites,
            } as Ticker
          }
          callback={callback}
        />
        <input name="Submit" type="submit" value="Submit" form="configureWebsites" />
      </>
    )
  }

  it('should render the component', async () => {
    renderWithProviders(component({ websites: [] }))

    expect(screen.getByRole('button', { name: 'Add Origin' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Add Origin' }))

    expect(screen.getByPlaceholderText('https://example.com')).toBeInTheDocument()

    await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'https://example.com')

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'success' }))

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(callback).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/tickers/1/websites', {
      body: JSON.stringify({ websites: [{ origin: 'https://example.com' }] }),
      headers: {
        Accept: 'application/json',
        Authorization: 'Bearer ' + userToken,
        'Content-Type': 'application/json',
      },
      method: 'put',
    })
  })

  it('should render existing websites with delete button', async () => {
    renderWithProviders(component({ websites: [{ id: 1, origin: 'https://example.com' } as TickerWebsite] }))

    expect(screen.getByDisplayValue('https://example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(screen.queryByDisplayValue('https://example.com')).not.toBeInTheDocument()
  })

  it('should fail when URL is already exists', async () => {
    renderWithProviders(component({ websites: [] }))

    expect(screen.getByRole('button', { name: 'Add Origin' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Add Origin' }))

    expect(screen.getByPlaceholderText('https://example.com')).toBeInTheDocument()

    await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'https://example.com')

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'error' }))

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('should fail when request fails', async () => {
    renderWithProviders(component({ websites: [] }))

    expect(screen.getByRole('button', { name: 'Add Origin' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Add Origin' }))

    expect(screen.getByPlaceholderText('https://example.com')).toBeInTheDocument()

    await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'https://example.com')

    fetchMock.mockRejectOnce()

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('should submit the origin without path and trailing slash', async () => {
    renderWithProviders(component({ websites: [{ id: 1, origin: 'https://example.com/' }] }))

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'success' }))

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(callback).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][1]?.body).toBe(JSON.stringify({ websites: [{ id: 1, origin: 'https://example.com' }] }))
  })

  it('should show an error when the origin is invalid', async () => {
    renderWithProviders(component({ websites: [] }))

    await userEvent.click(screen.getByRole('button', { name: 'Add Origin' }))
    await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText('Invalid URL')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('should submit when all origins are removed', async () => {
    renderWithProviders(component({ websites: [{ id: 1, origin: 'https://example.com' }] }))

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'success' }))

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(callback).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][1]?.body).toBe(JSON.stringify({ websites: [] }))
  })

  it('should tell when a website is used by another ticker', async () => {
    renderWithProviders(
      <>
        {component({ websites: [{ id: 1, origin: 'https://example.com' }] })}
        <Notification />
      </>
    )

    fetchMock.mockResponseOnce(JSON.stringify({ status: 'error', error: { code: 1000, message: 'website already in use by another ticker' } }), { status: 400 })

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText('At least one website is already used by another ticker')).toBeInTheDocument()
    expect(callback).not.toHaveBeenCalled()
  })
})
