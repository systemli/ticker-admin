import { faPaperPlane } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Alert, Box, Button, FormGroup, Stack, TextField } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { FC, KeyboardEvent, useEffect, useRef, useState } from 'react'
import { SubmitHandler, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { handleApiCall } from '../../api/Api'
import { postMessageApi } from '../../api/Message'
import { Ticker } from '../../api/Ticker'
import useAuth from '../../contexts/useAuth'
import useNotification from '../../contexts/useNotification'
import { draftKey, loadDraft, saveDraft } from '../../lib/draft'
import palette from '../../theme/palette'
import AttachmentsPreview from './AttachmentsPreview'
import { Emoji } from './Emoji'
import EmojiPicker from './EmojiPicker'
import MessageFormCounter from './MessageFormCounter'
import UploadButton from './UploadButton'
import useAttachments from './useAttachments'

interface Props {
  ticker: Ticker
}

interface FormValues {
  message: string
}

const MessageForm: FC<Props> = ({ ticker }) => {
  const { t } = useTranslation()
  const { createNotification } = useNotification()
  const { token, user } = useAuth()
  const key = draftKey(user?.id, ticker.id)
  const [draft] = useState(() => loadDraft(key))
  const {
    formState: { errors },
    handleSubmit,
    reset,
    register,
    control,
    setValue,
  } = useForm<FormValues>({ defaultValues: { message: draft.message }, mode: 'onSubmit' })
  const queryClient = useQueryClient()
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [sendFailed, setSendFailed] = useState<boolean>(false)
  const { attachments, addFiles, retry, remove, clear, hasFailed, isUploading } = useAttachments(ticker, draft.uploads)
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
    setSendFailed(false)

    const uploads = attachments.flatMap(({ upload }) => (upload ? [upload.id] : []))

    try {
      await handleApiCall(postMessageApi(token, ticker.id.toString(), data.message, uploads), {
        onSuccess: () => {
          // The form may be gone already, when the user left the page while sending
          saveDraft(key, { message: '', uploads: [] })
          // reset() alone changes the value too late for the field to shrink again
          setValue('message', '')
          reset(undefined, { keepValues: true })
          clear()
          createNotification({ content: t('message.posted'), severity: 'success' })
        },
        onError: () => setSendFailed(true),
        onFailure: () => setSendFailed(true),
      })
    } finally {
      setIsSubmitting(false)
      // Also after an error, as the message may have been published nevertheless
      void queryClient.invalidateQueries({ queryKey: ['messages', ticker.id] })
    }
  }

  const message = useWatch({ control, name: 'message' })

  useEffect(() => {
    saveDraft(key, { message, uploads: attachments.flatMap(({ upload }) => upload ?? []) })
  }, [attachments, key, message])

  const disabled = !ticker.active || isSubmitting
  const sendDisabled = disabled || hasFailed || isUploading
  const color = disabled ? palette.action.disabled : palette.primary['main']
  const placeholder = ticker.active ? t('message.writeActive') : t('message.writeInactive')

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.nativeEvent.isComposing) return

    event.preventDefault()
    if (!sendDisabled && !event.repeat) void handleSubmit(onSubmit)()
  }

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
            maxRows={8}
            minRows={3}
            multiline
            name="message"
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={!ticker.active}
            slotProps={{ htmlInput: { readOnly: isSubmitting } }}
          />
        </FormGroup>
        {sendFailed ? (
          <Alert onClose={() => setSendFailed(false)} severity="error" sx={{ mb: 1 }}>
            {t('message.errorNotConfirmed')}
          </Alert>
        ) : null}
        {hasFailed ? (
          <Alert severity="error" sx={{ mb: 1 }}>
            {t('message.errorUpload')}
          </Alert>
        ) : null}
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex' }}>
            <Button
              disabled={sendDisabled}
              loading={isSubmitting || isUploading}
              loadingPosition="start"
              startIcon={<FontAwesomeIcon icon={faPaperPlane} />}
              sx={{ mr: 1, whiteSpace: 'nowrap' }}
              type="submit"
              variant="contained"
            >
              {t(isSubmitting ? 'message.sending' : isUploading ? 'message.uploading' : 'action.send')}
            </Button>
            <EmojiPicker color={color} disabled={disabled} onChange={onSelectEmoji} />
            <UploadButton color={color} disabled={disabled} onSelect={addFiles} />
          </Box>
          <MessageFormCounter letterCount={message?.length || 0} maxLength={maxLength} />
        </Stack>
        <Box>
          <AttachmentsPreview attachments={attachments} onDelete={remove} onRetry={retry} />
        </Box>
      </form>
    </Box>
  )
}

export default MessageForm
