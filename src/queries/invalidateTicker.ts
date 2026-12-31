import { QueryClient } from '@tanstack/react-query'

export function invalidateTicker(queryClient: QueryClient, id?: number) {
  queryClient.invalidateQueries({ queryKey: ['tickers'] })
  queryClient.invalidateQueries({ queryKey: ['ticker', id] })
}
