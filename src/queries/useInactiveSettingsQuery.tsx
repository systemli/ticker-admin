import { useQuery } from '@tanstack/react-query'
import { throwOnError } from '../api/Api'
import { fetchInactiveSettingsApi } from '../api/Settings'

interface Props {
  token: string
}

const useInactiveSettingsQuery = ({ token }: Props) => {
  return useQuery({ queryKey: ['inactive_settings'], queryFn: () => throwOnError(fetchInactiveSettingsApi(token)) })
}

export default useInactiveSettingsQuery
