import data from '@emoji-mart/data'
import Picker from '@emoji-mart/react'
import { faSmile } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Box, Drawer, IconButton, Popper, useMediaQuery } from '@mui/material'
import React, { FC } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import palette from '../../theme/palette'
import { Emoji } from './Emoji'

interface Props {
  color?: string
  disabled: boolean
  onChange: (emoji: Emoji) => void
}

const EmojiPicker: FC<Props> = ({ color, disabled, onChange }) => {
  const { t } = useTranslation()
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null)

  const isSmallScreen = useMediaQuery('(max-width:599.95px), (max-height:599.95px)')

  const handleChange = (emoji: Emoji) => {
    // Close synchronously, so the drawer releases the focus before onChange may move it
    flushSync(() => setAnchorEl(null))
    onChange(emoji)
  }

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(anchorEl ? null : event.currentTarget)
    event.stopPropagation()
  }

  const open = Boolean(anchorEl)
  color = color ?? palette.primary['main']
  const id = open ? 'simple-popper' : undefined

  return (
    <Box>
      <IconButton aria-label={t('action.emoji')} component="span" onClick={handleClick} style={{ marginRight: '8px' }} disabled={disabled}>
        <FontAwesomeIcon color={color} icon={faSmile} size="xs" />
      </IconButton>
      {isSmallScreen ? (
        <Drawer
          anchor="bottom"
          onClose={() => setAnchorEl(null)}
          open={open}
          sx={{ '& em-emoji-picker': { width: '100%', height: 'min(435px, 70dvh)', minHeight: 0 } }}
        >
          <Picker
            data={data}
            dynamicWidth
            emojiButtonSize={44}
            emojiSize={28}
            onEmojiSelect={handleChange}
            previewPosition="none"
            skinTonePosition="search"
            theme="light"
          />
        </Drawer>
      ) : (
        <Popper anchorEl={anchorEl} id={id} open={open}>
          <Picker data={data} onClickOutside={() => setAnchorEl(null)} onEmojiSelect={handleChange} theme="light" />
        </Popper>
      )}
    </Box>
  )
}

export default EmojiPicker
