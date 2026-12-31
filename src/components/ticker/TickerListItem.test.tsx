import { Table } from '@mui/material'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Ticker, TickerWebsite } from '../../api/Ticker'
import { createFullWrapper, setMockToken, userToken } from '../../tests/utils'
import TickerListItems from './TickerListItems'

describe('TickerListItem', () => {
  beforeEach(() => {
    setMockToken(userToken)
    fetchMock.resetMocks()
  })

  it('should show new origins in the list after configuring websites', async () => {
    let websites: Array<TickerWebsite> = []
    const ticker = () =>
      ({
        id: 1,
        title: 'Ticker',
        active: true,
        websites,
        information: {},
        mastodon: { server: '' },
        telegram: { channelName: '' },
        bluesky: { handle: '' },
        signalGroup: {},
      }) as unknown as Ticker

    fetchMock.mockResponse(async (req: Request) => {
      if (req.method.toLowerCase() === 'put') {
        websites = (await req.json()).websites.map((website: TickerWebsite, index: number) => ({ id: index + 1, origin: website.origin }))
        return JSON.stringify({ status: 'success', data: { ticker: ticker() } })
      }
      if (req.url.includes('/features')) {
        return JSON.stringify({ status: 'success', data: { features: {} } })
      }
      return JSON.stringify({ status: 'success', data: { tickers: [ticker()] } })
    })

    render(
      <Table>
        <TickerListItems token={userToken} params={{}} />
      </Table>,
      { wrapper: createFullWrapper() }
    )

    expect(await screen.findByText('No origins')).toBeInTheDocument()

    await userEvent.click(screen.getByTestId('tickermenu'))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }))
    await userEvent.click(await screen.findByRole('tab', { name: 'Integrations' }))
    await userEvent.click(screen.getAllByRole('button', { name: 'Configure' })[0])
    await userEvent.click(screen.getByRole('button', { name: 'Add Origin' }))
    await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'https://example.org/')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('cell', { name: 'https://example.org', hidden: true })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'https://example.org', hidden: true })).toBeInTheDocument()
  }, 20000)
})
