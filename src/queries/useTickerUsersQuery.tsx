import { useQuery } from '@tanstack/react-query'
import { throwOnError } from '../api/Api'
import { Ticker, fetchTickerUsersApi } from '../api/Ticker'

interface Props {
  ticker: Ticker
  token: string
}

const useTickerUsersQuery = ({ ticker, token }: Props) => {
  return useQuery({
    queryKey: ['tickerUsers', ticker.id],
    queryFn: () => throwOnError(fetchTickerUsersApi(token, ticker)),
  })
}

export default useTickerUsersQuery
