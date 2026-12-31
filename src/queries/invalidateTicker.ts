import { QueryClient } from '@tanstack/react-query'

export function invalidateTicker(queryClient: QueryClient, id?: number) {
  void queryClient.invalidateQueries({ queryKey: ['tickers'] })
  void queryClient.invalidateQueries({ queryKey: ['ticker', id] })
}
