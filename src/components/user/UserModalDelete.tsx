import { useQueryClient } from '@tanstack/react-query'
import { FC, useCallback } from 'react'
import { handleApiCall } from '../../api/Api'
import { User, deleteUserApi } from '../../api/User'
import useAuth from '../../contexts/useAuth'
import useNotification from '../../contexts/useNotification'
import Modal from '../common/Modal'
import { useTranslation } from 'react-i18next'

interface Props {
  onClose: () => void
  open: boolean
  user: User
}

const UserModalDelete: FC<Props> = ({ onClose, open, user }) => {
  const { t } = useTranslation()
  const { createNotification } = useNotification()
  const { token } = useAuth()
  const queryClient = useQueryClient()

  const handleDelete = useCallback(() => {
    void handleApiCall(deleteUserApi(token, user), {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: ['users'] })
        createNotification({ content: t('user.permanentlyDeleted'), severity: 'success' })
        onClose()
      },
      onError: () => {
        createNotification({ content: t('user.errorPermanentDelete'), severity: 'error' })
      },
      onFailure: error => {
        createNotification({ content: error, severity: 'error' })
      },
    })
  }, [token, user, queryClient, createNotification, onClose, t])

  return (
    <Modal dangerActionButtonText={t('action.delete')} onClose={onClose} onDangerAction={handleDelete} open={open} title={t('user.delete')}>
      {t('user.questionPermanentDelete')}
    </Modal>
  )
}

export default UserModalDelete
