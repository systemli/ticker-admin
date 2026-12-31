import { faImages } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { IconButton } from '@mui/material'
import { ChangeEvent, FC, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import palette from '../../theme/palette'

interface Props {
  color?: string
  disabled: boolean
  onSelect: (files: File[]) => void
}

const UploadButton: FC<Props> = ({ color, disabled, onSelect }) => {
  const { t } = useTranslation()
  const ref = useRef<HTMLInputElement>(null)

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    // Allows to select the same file again
    e.target.value = ''
    onSelect(files)
  }

  color = color ?? palette.primary['main']

  return (
    <>
      <IconButton aria-label={t('action.upload')} onClick={() => ref.current?.click()} sx={{ mr: 1 }} disabled={disabled}>
        <FontAwesomeIcon color={color} icon={faImages} size="xs" />
      </IconButton>
      <input ref={ref} accept="image/jpeg,image/png,image/gif" aria-label={t('action.upload')} hidden multiple onChange={handleChange} type="file" />
    </>
  )
}

export default UploadButton
