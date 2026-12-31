import { faPaperPlane } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Box, Button, FormGroup, Stack, TextField } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { FC, useCallback, useEffect, useRef, useState } from 'react'
import { SubmitHandler, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { handleApiCall } from '../../api/Api'
import { postMessageApi } from '../../api/Message'
import { Ticker } from '../../api/Ticker'
import { Upload } from '../../api/Upload'
import useAuth from '../../contexts/useAuth'
import useNotification from '../../contexts/useNotification'
import palette from '../../theme/palette'
import AttachmentsPreview from './AttachmentsPreview'
import { Emoji } from './Emoji'
import EmojiPicker from './EmojiPicker'
import MessageFormCounter from './MessageFormCounter'
import UploadButton from './UploadButton'

interface Props {
  ticker: Ticker
}

interface FormValues {
  message: string
}

const MessageForm: FC<Props> = ({ ticker }) => {
  const { t } = useTranslation()
  const { createNotification } = useNotification()
  const {
    formState: { isSubmitSuccessful, errors },
    handleSubmit,
    reset,
    register,
    control,
    setValue,
  } = useForm<FormValues>({ mode: 'onSubmit' })
  const { token } = useAuth()
  const queryClient = useQueryClient()
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [attachments, setAttachments] = useState<Upload[]>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  /**
   * Calculates the maximum length of a message based on the given ticker's configuration.
   * If the ticker's Mastodon integration is active, the maximum length is 500 characters.
   * Otherwise, the maximum length is 4096 characters (Telegram message limit).
   * @param ticker - The ticker object to calculate the maximum message length for.
   * @returns The maximum length of a message for the given ticker.
   */
  const maxLength: number = (function (ticker: Ticker) {
    if (ticker.bluesky.active) {
      return 300
    }

    if (ticker.mastodon.active) {
      return 500
    }

    return 4096
  })(ticker)

  const onUpload = useCallback((uploads: Upload[]) => {
    setAttachments(prev => prev.concat(uploads))
  }, [])

  const onUploadDelete = useCallback((upload: Upload) => {
    setAttachments(prev => prev.filter(attachment => attachment.id !== upload.id))
  }, [])

  const onSelectEmoji = (emoji: Emoji) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const { value, selectionStart, selectionEnd } = textarea
    const after = value.slice(selectionEnd)
    const inserted = emoji.native + (/^\s/.test(after) ? '' : ' ')
    const cursor = selectionStart + inserted.length

    setValue('message', value.slice(0, selectionStart) + inserted + after)
    textarea.setSelectionRange(cursor, cursor)
    textarea.focus()
  }

  const onSubmit: SubmitHandler<FormValues> = async data => {
    setIsSubmitting(true)

    const uploads = attachments.map(upload => {
      return upload.id
    })

    try {
      await handleApiCall(postMessageApi(token, ticker.id.toString(), data.message, uploads), {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['messages', ticker.id] })
          setAttachments([])
          createNotification({ content: t('message.posted'), severity: 'success' })
        },
        onError: () => {
          createNotification({ content: t('message.errorFailedToPost'), severity: 'error' })
        },
        onFailure: () => {
          createNotification({ content: t('message.errorFailedToPost'), severity: 'error' })
        },
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  useEffect(() => {
    reset({
      message: '',
    })
  }, [isSubmitSuccessful, reset])

  const message = useWatch({ control, name: 'message' })
  const disabled = !ticker.active || isSubmitting
  const color = disabled ? palette.action.disabled : palette.primary['main']
  const placeholder = ticker.active ? t('message.writeActive') : t('writeInactive')

  return (
    <Box>
      <form id="sendMessage" onSubmit={handleSubmit(onSubmit)}>
        <FormGroup sx={{ mb: 1 }}>
          <TextField
            {...register('message', {
              required: true,
              maxLength: maxLength,
            })}
            aria-label={t('message.writeActive')}
            autoComplete="off"
            color={errors.message ? 'error' : 'primary'}
            error={!!errors.message}
            inputRef={textareaRef}
            helperText={
              errors.message?.type === 'maxLength' ? t('message.errorTooLong') : errors.message?.type === 'required' ? t('message.errorRequired') : null
            }
            multiline
            name="message"
            placeholder={placeholder}
            rows="3"
            disabled={!ticker.active}
          />
        </FormGroup>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex' }}>
            <Button disabled={disabled} startIcon={<FontAwesomeIcon icon={faPaperPlane} />} sx={{ mr: 1 }} type="submit" variant="contained">
              {t('action.send')}
            </Button>
            <EmojiPicker color={color} disabled={disabled} onChange={onSelectEmoji} />
            <UploadButton color={color} disabled={disabled} onUpload={onUpload} ticker={ticker} />
          </Box>
          <MessageFormCounter letterCount={message?.length || 0} maxLength={maxLength} />
        </Stack>
        <Box>
          <AttachmentsPreview attachments={attachments} onDelete={onUploadDelete} />
        </Box>
      </form>
    </Box>
  )
}

export default MessageForm
