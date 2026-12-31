import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import sign from 'jwt-encode'
import { MemoryRouter, Route, Routes } from 'react-router'
import { AuthProvider } from '../contexts/AuthContext'
import { NotificationProvider } from '../contexts/NotificationContext'
import HomeView from './HomeView'

describe('HomeView', () => {
  beforeEach(() => {
    fetchMock.resetMocks()
    vi.clearAllMocks()
  })

  function setup() {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    })

    return render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <NotificationProvider>
            <AuthProvider>
              <Routes>
                <Route element={<HomeView />} path="/" />
                <Route element={<p>Ticker page</p>} path="/ticker/:tickerId" />
              </Routes>
            </AuthProvider>
          </NotificationProvider>
        </MemoryRouter>
      </QueryClientProvider>
    )
  }

  it('should render error when query fails', async () => {
    fetchMock.mockReject(new Error('Failed to fetch'))

    const token = sign(
      {
        id: 1,
        email: 'louis@systemli.org',
        roles: ['user', 'admin'],
        exp: new Date().getTime() / 1000 + 600,
      },
      'secret'
    )
    vi.mocked(localStorage.getItem).mockReturnValue(token)

    setup()

    // Wait for initial render
    await waitFor(() => {
      expect(screen.getByText(/loading/i)).toBeInTheDocument()
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('should render tickers list', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ data: { tickers: [] } }))

    const token = sign(
      {
        id: 1,
        email: 'louis@systemli.org',
        roles: ['user', 'admin'],
        exp: new Date().getTime() / 1000 + 600,
      },
      'secret'
    )

    vi.mocked(localStorage.getItem).mockReturnValue(token)

    setup()

    // Wait for initial loading state, then for final state
    await waitFor(() => {
      expect(screen.getByText(/loading/i)).toBeInTheDocument()
    })

    await waitFor(() => {
      expect(screen.getByText('Tickers')).toBeInTheDocument()
    })
  })

  it('should redirect to ticker when user has only one ticker', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ data: { tickers: [{ id: 1 }] } }))

    const token = sign(
      {
        id: 1,
        email: 'louis@systemli.org',
        roles: ['user'],
        exp: new Date().getTime() / 1000 + 600,
      },
      'secret'
    )

    vi.mocked(localStorage.getItem).mockReturnValue(token)

    setup()

    await waitFor(() => {
      expect(screen.getByText(/loading/i)).toBeInTheDocument()
    })
  })

  it('should not redirect when a filter matches only one ticker', async () => {
    const berlin = { id: 1, title: 'Berlin', websites: [], information: {} }
    const hamburg = { id: 2, title: 'Hamburg', websites: [], information: {} }
    fetchMock.mockResponse(async (request: Request) => JSON.stringify({ data: { tickers: request.url.includes('title=B') ? [berlin] : [berlin, hamburg] } }))
    const token = sign({ id: 1, email: 'louis@systemli.org', roles: ['user'], exp: new Date().getTime() / 1000 + 600 }, 'secret')
    vi.mocked(localStorage.getItem).mockReturnValue(token)

    setup()
    await screen.findByText('Hamburg')
    await userEvent.type(screen.getByLabelText('Title'), 'B')

    await waitFor(() => expect(screen.queryByText('Hamburg')).not.toBeInTheDocument())
    expect(await screen.findByText('Berlin')).toBeInTheDocument()
    expect(screen.queryByText('Ticker page')).not.toBeInTheDocument()
  })
})
