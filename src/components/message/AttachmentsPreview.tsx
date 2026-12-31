import { ImageList } from '@mui/material'
import { FC } from 'react'
import AttachmentPreview from './AttachmentPreview'
import { Attachment } from './useAttachments'

interface Props {
  attachments: Attachment[]
  onDelete: (attachment: Attachment) => void
  onRetry: (attachment: Attachment) => void
}

const AttachmentsPreview: FC<Props> = ({ attachments, onDelete, onRetry }) => {
  if (attachments.length === 0) {
    return null
  }

  return (
    <ImageList cols={3} sx={{ mt: 1 }}>
      {attachments.map(attachment => (
        <AttachmentPreview key={attachment.key} attachment={attachment} onDelete={onDelete} onRetry={onRetry} />
      ))}
    </ImageList>
  )
}

export default AttachmentsPreview
