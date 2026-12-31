import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import sign from 'jwt-encode'
import { MemoryRouter, Route, Routes } from 'react-router'
import { vi } from 'vitest'
import ProtectedRoute from '../components/ProtectedRoute'
import { AuthProvider } from '../contexts/AuthContext'
import { NotificationProvider } from '../contexts/NotificationContext'
import TickerView from './TickerView'

describe('TickerView', function () {
  function setup() {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    })
    const view = render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/ticker/1']}>
          <NotificationProvider>
            <AuthProvider>
              <Routes>
                <Route element={<ProtectedRoute outlet={<TickerView />} role="user" />} path="/ticker/:tickerId" />
              </Routes>
            </AuthProvider>
          </NotificationProvider>
        </MemoryRouter>
      </QueryClientProvider>
    )

    return { ...view, client }
  }

  beforeEach(() => {
    vi.mocked(localStorage.getItem).mockReturnValue(
      sign(
        {
          id: 1,
          email: 'louis@systemli.org',
          roles: ['user'],
          exp: new Date().getTime() / 1000 + 600,
        },
        'secret'
      )
    )
    fetchMock.resetMocks()
  })

  it('should render error when query fails', async function () {
    fetchMock.mockReject(new Error('Failed to fetch'))

    setup()

    expect(fetchMock).toHaveBeenCalledTimes(1)

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    expect(await screen.findByText('Unable to fetch tickers from server.')).toBeInTheDocument()
  })

  it('should render not found when the API does not know the ticker', async function () {
    fetchMock.mockResponseOnce(JSON.stringify({ status: 'error', error: { code: 1001, message: 'ticker not found' } }), { status: 404 })

    setup()

    expect(await screen.findByText('Ticker not found.')).toBeInTheDocument()
  })

  it('should keep the draft and messages when a refresh fails', async function () {
    const ticker = { id: 1, title: 'Ticker Title', active: true, websites: [], mastodon: {}, telegram: {}, bluesky: {}, signalGroup: {} }
    const message = { id: 1, ticker: 1, text: 'Published message', createdAt: new Date(), attachments: [] }
    fetchMock.mockResponse(async (req: Request) =>
      JSON.stringify({ status: 'success', data: req.url.includes('/messages') ? { messages: [message] } : { ticker } })
    )
    const { client } = setup()

    expect(await screen.findByText('Published message')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox'), 'My draft')

    fetchMock.mockResponse('<html>Bad Gateway</html>', { status: 502 })
    await act(() => client.invalidateQueries())

    expect(await screen.findAllByText('Could not refresh. You may see outdated content.')).toHaveLength(2)
    expect(screen.getByRole('textbox')).toHaveValue('My draft')
    expect(screen.getByText('Published message')).toBeInTheDocument()
  })

  it('should render the ticker', async function () {
    fetchMock.doMockOnceIf(
      /\/api\/admin\/tickers\/1/,
      JSON.stringify({
        data: {
          ticker: {
            id: 1,
            createdAt: new Date(),
            title: 'Ticker Title',
            description: 'Description',
            active: true,
            information: {},
            mastodon: {},
            twitter: {},
            telegram: {},
            bluesky: { replyRestriction: '' },
            signalGroup: {},
            location: {},
            websites: [],
          },
        },
        status: 'success',
      })
    )
    fetchMock.doMockOnceIf(
      /\/api\/admin\/messages/,
      JSON.stringify({
        data: {
          messages: [
            {
              id: 1,
              ticker: 1,
              text: 'Message',
              createdAt: new Date(),
              geoInformation: '{"type":"FeatureCollection","features":[]}',
              attachments: [],
            },
          ],
        },
        status: 'success',
      })
    )

    setup()

    expect(fetchMock).toHaveBeenCalledTimes(1)

    // Loader for the Ticker
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Ticker Title' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Configure Ticker' })).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
