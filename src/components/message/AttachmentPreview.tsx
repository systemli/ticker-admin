import { FC } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Button, CircularProgress, IconButton, ImageListItem, Stack, Typography } from '@mui/material'
import { mediaUrl } from '../../api/Api'
import { faRotateRight, faXmarkSquare } from '@fortawesome/free-solid-svg-icons'
import { useTranslation } from 'react-i18next'
import { Attachment } from './useAttachments'

interface Props {
  attachment: Attachment
  onDelete: (attachment: Attachment) => void
  onRetry: (attachment: Attachment) => void
}

const AttachmentPreview: FC<Props> = ({ attachment, onDelete, onRetry }) => {
  const { t } = useTranslation()
  const { failed, name, upload } = attachment

  return (
    <ImageListItem sx={{ position: 'relative' }}>
      {upload ? (
        <img alt="" src={mediaUrl(upload.url)} style={{ objectFit: 'cover' }} />
      ) : (
        <Stack
          spacing={1}
          sx={{ alignItems: 'center', bgcolor: 'background.neutral', border: 1, borderColor: failed ? 'error.main' : 'divider', height: '100%', pt: 5, px: 1 }}
        >
          {failed ? (
            <Button color="error" onClick={() => onRetry(attachment)} startIcon={<FontAwesomeIcon icon={faRotateRight} />}>
              {t('action.retry')}
            </Button>
          ) : (
            <CircularProgress aria-label={t('message.uploading')} size={32} />
          )}
          <Typography noWrap sx={{ maxWidth: '100%' }} variant="caption">
            {name}
          </Typography>
        </Stack>
      )}
      <IconButton aria-label={t('action.delete')} onClick={() => onDelete(attachment)} sx={{ position: 'absolute', right: 0 }}>
        <FontAwesomeIcon icon={faXmarkSquare} />
      </IconButton>
    </ImageListItem>
  )
}

export default AttachmentPreview
