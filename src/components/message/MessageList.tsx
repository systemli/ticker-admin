import { Button, CircularProgress } from '@mui/material'
import { FC, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Ticker } from '../../api/Ticker'
import useAuth from '../../contexts/useAuth'
import useMessagesQuery from '../../queries/useMessagesQuery'
import ErrorView from '../../views/ErrorView'
import RefreshAlert from '../common/RefreshAlert'
import Loader from '../Loader'
import Message from './Message'

interface Props {
  ticker: Ticker
}

const MessageList: FC<Props> = ({ ticker }) => {
  const { t } = useTranslation()
  const { token } = useAuth()
  const { data, fetchNextPage, isFetchingNextPage, hasNextPage, isError, isPending } = useMessagesQuery({ token, ticker })

  useEffect(() => {
    let fetching = false

    const handleScroll = async (e: Event) => {
      const target = e.target as Document
      if (target === null || target.scrollingElement === null) {
        return
      }

      const { scrollHeight, scrollTop, clientHeight } = target.scrollingElement
      if (!fetching && scrollHeight - scrollTop <= clientHeight * 1.2) {
        fetching = true
        if (hasNextPage) await fetchNextPage()
        fetching = false
      }
    }

    document.addEventListener('scroll', handleScroll)

    return () => {
      document.removeEventListener('scroll', handleScroll)
    }
  }, [fetchNextPage, hasNextPage])

  if (isPending) {
    return <Loader />
  }

  if (!data) {
    return <ErrorView queryKey={['messages', ticker.id]}>{t('message.errorUnableToFetch')}</ErrorView>
  }

  return (
    <>
      {isError ? <RefreshAlert queryKey={['messages', ticker.id]} /> : null}
      {data.pages.map(group => group.data?.messages.map(message => <Message key={message.id} message={message} />))}
      {isFetchingNextPage ? (
        <CircularProgress size="3rem" />
      ) : hasNextPage ? (
        <Button disabled={!hasNextPage || isFetchingNextPage} onClick={() => fetchNextPage()} variant="outlined">
          {t('message.loadMore')}
        </Button>
      ) : null}
    </>
  )
}

export default MessageList
