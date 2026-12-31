import { FC } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import Loader from '../components/Loader'
import useAuth from '../contexts/useAuth'
import useTickersQuery from '../queries/useTickersQuery'
import ErrorView from './ErrorView'
import Layout from './Layout'
import TickerListView from './TickerListView'

const HomeView: FC = () => {
  const { t } = useTranslation()
  const { token, user } = useAuth()
  const [params] = useSearchParams()
  const { data, error, isLoading } = useTickersQuery({
    token,
    params: {
      order_by: params.get('order_by') ?? 'id',
      sort: params.get('sort') === 'asc' ? 'asc' : 'desc',
      title: params.get('title') ?? undefined,
      origin: params.get('origin') ?? undefined,
      active: params.get('active') === 'true' ? true : params.get('active') === 'false' ? false : undefined,
    },
  })

  if (isLoading) {
    return (
      <Layout>
        <Loader />
      </Layout>
    )
  }

  if (error && !data) {
    return (
      <Layout>
        <ErrorView queryKey={['tickers']}>
          <p>{t('tickers.errorUnableToFetch')}</p>
        </ErrorView>
      </Layout>
    )
  }

  const isFiltered = params.has('title') || params.has('origin') || params.has('active')
  const tickers = data?.data?.tickers || []

  if (!user?.roles.includes('admin') && tickers.length === 1 && !isFiltered) {
    return <Navigate replace to={`/ticker/${tickers[0].id}`} />
  }

  return <TickerListView />
}

export default HomeView
