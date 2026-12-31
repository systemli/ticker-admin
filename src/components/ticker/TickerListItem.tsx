import { faCheck, faHandPointer, faPencil, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MoreVert } from '@mui/icons-material'
import { colors, IconButton, MenuItem, MenuList, Popover, TableCell, TableRow, Typography } from '@mui/material'
import React, { FC, memo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Ticker } from '../../api/Ticker'
import useAuth from '../../contexts/useAuth'
import TickerModalDelete from './TickerModalDelete'
import TickerModalForm from './TickerModalForm'
import { useTranslation } from 'react-i18next'

interface Props {
  ticker: Ticker
}

const TickerListItem: FC<Props> = ({ ticker }: Props) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [formModalOpen, setFormModalOpen] = useState<boolean>(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleUse = () => {
    void navigate(`/ticker/${ticker.id}`)
  }

  const origins = ticker.websites.length > 0 ? ticker.websites.map(website => website.origin).join(', ') : t('integrations.website.noOrigins')

  return (
    <TableRow hover style={{ cursor: 'pointer' }}>
      <TableCell align="center" onClick={handleUse} padding="none" size="small">
        {ticker.id}
      </TableCell>
      <TableCell align="center" onClick={handleUse} padding="none" size="small">
        {ticker.active ? <FontAwesomeIcon aria-hidden="true" icon={faCheck} /> : <FontAwesomeIcon aria-hidden="true" icon={faXmark} />}
      </TableCell>
      <TableCell onClick={handleUse}>{ticker.title}</TableCell>
      <TableCell onClick={handleUse}>{origins}</TableCell>
      <TableCell align="right">
        <IconButton aria-label={t('action.menu')} data-testid="tickermenu" onClick={handleMenu} size="large">
          <MoreVert />
        </IconButton>
        <Popover
          slotProps={{
            paper: {
              sx: {
                p: 1,
                width: 140,
                '& .MuiMenuItem-root': {
                  px: 1,
                  borderRadius: 0.75,
                },
              },
            },
          }}
          anchorEl={anchorEl}
          anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
          onClose={handleClose}
          open={Boolean(anchorEl)}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <MenuList>
            <MenuItem
              onClick={() => {
                handleClose()
                handleUse()
              }}
            >
              <FontAwesomeIcon aria-hidden="true" icon={faHandPointer} />
              <Typography sx={{ ml: 2 }}>{t('action.use')}</Typography>
            </MenuItem>
            <MenuItem
              onClick={() => {
                handleClose()
                setFormModalOpen(true)
              }}
            >
              <FontAwesomeIcon aria-hidden="true" icon={faPencil} />
              <Typography sx={{ ml: 2 }}>{t('action.edit')}</Typography>
            </MenuItem>
            {user?.roles.includes('admin') ? (
              <>
                <MenuItem
                  onClick={() => {
                    handleClose()
                    setDeleteModalOpen(true)
                  }}
                  sx={{ color: colors.red[400] }}
                >
                  <FontAwesomeIcon aria-hidden="true" icon={faTrash} />
                  <Typography sx={{ ml: 2 }}>{t('action.delete')}</Typography>
                </MenuItem>
              </>
            ) : null}
          </MenuList>
        </Popover>
        <TickerModalForm onClose={() => setFormModalOpen(false)} open={formModalOpen} ticker={ticker} />
        <TickerModalDelete onClose={() => setDeleteModalOpen(false)} open={deleteModalOpen} ticker={ticker} />
      </TableCell>
    </TableRow>
  )
}

export default memo(TickerListItem)
