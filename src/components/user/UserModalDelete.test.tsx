import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { User } from '../../api/User'
import { adminToken, renderWithProviders, setMockToken } from '../../tests/utils'
import UserModalDelete from './UserModalDelete'

describe('UserModalDelete', () => {
  const onClose = vi.fn()
  const user = { id: 2, email: 'user@example.org' } as User

  beforeEach(() => {
    setMockToken(adminToken)
    fetchMock.resetMocks()
    onClose.mockClear()
  })

  it('should close after deleting the user', async () => {
    renderWithProviders(<UserModalDelete onClose={onClose} open user={user} />)
    fetchMock.mockResponseOnce(JSON.stringify({ status: 'success' }))

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(fetchMock).toHaveBeenCalledWith('/api/admin/users/2', expect.objectContaining({ method: 'delete' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('should stay open when the user could not be deleted', async () => {
    renderWithProviders(<UserModalDelete onClose={onClose} open user={user} />)
    fetchMock.mockResponseOnce(JSON.stringify({ status: 'error', error: { code: 1000, message: 'failed to save' } }), { status: 404 })

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()
  })
})
