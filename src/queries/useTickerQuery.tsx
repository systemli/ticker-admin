import { useQuery } from '@tanstack/react-query'
import { throwOnError } from '../api/Api'
import { fetchTickerApi } from '../api/Ticker'

interface Props {
  id: number
  token: string
}

const useTickerQuery = ({ id, token }: Props) => {
  return useQuery({
    queryKey: ['ticker', id],
    queryFn: () => throwOnError(fetchTickerApi(token, id)),
  })
}

export default useTickerQuery
