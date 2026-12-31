import { Alert, Button } from '@mui/material'
import { QueryKey, useQueryClient } from '@tanstack/react-query'
import { FC } from 'react'
import { useTranslation } from 'react-i18next'

interface Props {
  queryKey: QueryKey
}

const RefreshAlert: FC<Props> = ({ queryKey }) => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  return (
    <Alert
      action={
        <Button color="inherit" onClick={() => queryClient.invalidateQueries({ queryKey })} size="small">
          {t('action.reload')}
        </Button>
      }
      severity="warning"
      sx={{ mb: 2 }}
    >
      {t('error.refreshFailed')}
    </Alert>
  )
}

export default RefreshAlert
