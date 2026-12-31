import { Delete } from '@mui/icons-material'
import { Button, FormControl, FormGroup, FormHelperText, Grid, IconButton, InputAdornment, OutlinedInput, Typography } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { FC } from 'react'
import { SubmitHandler, useFieldArray, useForm } from 'react-hook-form'
import { handleApiCall } from '../../api/Api'
import { putTickerWebsitesApi, Ticker, TickerWebsite } from '../../api/Ticker'
import useAuth from '../../contexts/useAuth'
import useNotification from '../../contexts/useNotification'
import { normalizeOrigin } from '../../lib/origin'
import { invalidateTicker } from '../../queries/invalidateTicker'
import { useTranslation } from 'react-i18next'

interface Props {
  callback: () => void
  ticker: Ticker
}

interface FormData {
  websites: Array<TickerWebsite>
}

const WebsiteForm: FC<Props> = ({ callback, ticker }) => {
  const { t } = useTranslation()
  const { createNotification } = useNotification()
  const { token } = useAuth()
  const {
    control,
    handleSubmit,
    register,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: { websites: ticker.websites },
  })
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'websites',
  })
  const queryClient = useQueryClient()

  const onSubmit: SubmitHandler<FormData> = data => {
    const websites = data.websites.map(website => ({ ...website, origin: normalizeOrigin(website.origin) ?? website.origin }))

    void handleApiCall(putTickerWebsitesApi(token, ticker, websites), {
      onSuccess: () => {
        invalidateTicker(queryClient, ticker.id)
        createNotification({ content: t('integrations.website.updated'), severity: 'success' })
        callback()
      },
      onError: response => {
        const inUse = response.error?.message === 'website already in use by another ticker'
        createNotification({ content: t(inUse ? 'integrations.website.errorInUse' : 'integrations.website.errorUpdate'), severity: 'error' })
      },
      onFailure: error => {
        createNotification({ content: error, severity: 'error' })
      },
    })
  }

  return (
    <form id="configureWebsites" onSubmit={handleSubmit(onSubmit)}>
      <Grid columnSpacing={{ xs: 1, sm: 2, md: 3 }} container rowSpacing={1}>
        <Grid size={{ xs: 12 }}>
          <Typography>{t('integrations.website.configureMessage')}</Typography>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <FormGroup>
            {fields.map((field, index) => (
              <FormControl sx={{ mb: 1 }} error={!!errors.websites?.[index]?.origin} key={field.id}>
                <OutlinedInput
                  key={field.id}
                  {...register(`websites.${index}.origin`, {
                    validate: value => normalizeOrigin(value) !== undefined || 'Invalid URL',
                  })}
                  placeholder="https://example.com"
                  required
                  sx={{ width: '100%' }}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton aria-label={t('action.delete')} onClick={() => remove(index)} edge="end" size="small">
                        <Delete />
                      </IconButton>
                    </InputAdornment>
                  }
                />
                <FormHelperText>{errors.websites?.[index]?.origin?.message}</FormHelperText>
              </FormControl>
            ))}
          </FormGroup>
          <Button onClick={() => append({ origin: '' } as TickerWebsite)}>{t('integrations.website.addOrigin')}</Button>
        </Grid>
      </Grid>
    </form>
  )
}

export default WebsiteForm
