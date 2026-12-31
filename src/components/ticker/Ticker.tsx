import { faGear } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Alert, Box, Button, Card, CardContent, Grid, Stack, Tooltip, Typography } from '@mui/material'
import { FC, useState } from 'react'
import { Ticker as Model } from '../../api/Ticker'
import useAuth from '../../contexts/useAuth'
import Loader from '../Loader'
import MessageForm from '../message/MessageForm'
import MessageList from '../message/MessageList'
import MessageListReload from '../message/MessageListReload'
import TickerCard from './TickerCard'
import TickerDangerZoneCard from './TickerDangerZoneCard'
import TickerModalForm from './TickerModalForm'
import TickerUsersCard from './TickerUsersCard'
import { useTranslation } from 'react-i18next'

interface Props {
  ticker?: Model
  isLoading: boolean
}

const Ticker: FC<Props> = ({ ticker, isLoading }) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [formModalOpen, setFormModalOpen] = useState<boolean>(false)

  const headline = () => (
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
      <Typography component="h2" gutterBottom sx={{ minWidth: 0, mr: 2, overflowWrap: 'anywhere' }} variant="h3">
        {ticker?.title ?? t('title.ticker')}
      </Typography>
      <Tooltip title={t('tickers.configure')}>
        <Button
          onClick={() => {
            setFormModalOpen(true)
          }}
          sx={{ minHeight: 44, minWidth: 44, p: 0 }}
          variant="outlined"
        >
          <FontAwesomeIcon icon={faGear} size="lg" />
        </Button>
      </Tooltip>
      <TickerModalForm
        onClose={() => {
          setFormModalOpen(false)
        }}
        open={formModalOpen}
        ticker={ticker}
      />
    </Stack>
  )

  if (ticker === undefined || isLoading) {
    return (
      <Grid container spacing={2}>
        <Grid size={{ xs: 12 }}>{headline()}</Grid>
        <Grid size={{ xs: 12 }}>
          <Loader />
        </Grid>
      </Grid>
    )
  }

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12 }}>{headline()}</Grid>
      {!ticker.active ? (
        <Grid size={{ xs: 12 }}>
          <Alert severity="warning">{t('tickers.disabled')}</Alert>
        </Grid>
      ) : null}
      <Grid size={{ md: 4, xs: 12 }} sx={{ display: { xs: 'none', md: 'block' } }}>
        <TickerCard ticker={ticker} />
        {user?.roles.includes('admin') ? (
          <>
            <Box sx={{ mt: 2 }}>
              <TickerUsersCard ticker={ticker} />
            </Box>
            <Box sx={{ mt: 2 }}>
              <TickerDangerZoneCard ticker={ticker} />
            </Box>
          </>
        ) : null}
      </Grid>
      <Grid container rowSpacing={2} size={{ md: 8, xs: 12 }} sx={{ display: 'flex', flexDirection: 'column' }}>
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <MessageForm key={ticker.id} ticker={ticker} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <MessageListReload ticker={ticker} />
        </Grid>
        <Grid size={{ xs: 12 }} sx={{ flexGrow: 1 }}>
          <MessageList ticker={ticker} />
        </Grid>
      </Grid>
    </Grid>
  )
}

export default Ticker
