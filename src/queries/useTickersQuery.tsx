import { useQuery } from '@tanstack/react-query'
import { throwOnError } from '../api/Api'
import { GetTickersQueryParams, fetchTickersApi } from '../api/Ticker'

interface Props {
  token: string
  params: GetTickersQueryParams
}

const useTickersQuery = ({ token, params }: Props) => {
  return useQuery({
    queryKey: ['tickers', params],
    queryFn: () => throwOnError(fetchTickersApi(token, params)),
    placeholderData: previousData => previousData,
  })
}

export default useTickersQuery
