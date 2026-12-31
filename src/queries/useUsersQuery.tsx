import { useQuery } from '@tanstack/react-query'
import { throwOnError } from '../api/Api'
import { fetchUsersApi } from '../api/User'

interface Props {
  token: string
}

const useUsersQuery = ({ token }: Props) => {
  return useQuery({ queryKey: ['users'], queryFn: () => throwOnError(fetchUsersApi(token)) })
}

export default useUsersQuery
