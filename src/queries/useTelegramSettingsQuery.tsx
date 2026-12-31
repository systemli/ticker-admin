import { useQuery } from '@tanstack/react-query'
import { throwOnError } from '../api/Api'
import { fetchTelegramSettingsApi } from '../api/Settings'

interface Props {
  token: string
}

const useTelegramSettingsQuery = ({ token }: Props) => {
  return useQuery({ queryKey: ['telegram_settings'], queryFn: () => throwOnError(fetchTelegramSettingsApi(token)) })
}

export default useTelegramSettingsQuery
