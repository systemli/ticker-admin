import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Upload } from '../../api/Upload'
import AttachmentPreview from './AttachmentPreview'
import { Attachment } from './useAttachments'

describe('AttachmentPreview', () => {
  const onDelete = vi.fn()
  const onRetry = vi.fn()

  const component = (attachment: Attachment) => <AttachmentPreview attachment={attachment} onDelete={onDelete} onRetry={onRetry} />

  const pending: Attachment = { key: 'file-1', name: 'image.jpg', failed: false }
  const failed: Attachment = { ...pending, failed: true }
  const uploaded: Attachment = {
    ...pending,
    upload: { id: 1, uuid: 'abc-123', createdAt: new Date(), url: 'https://example.com/image.jpg', content_type: 'image/jpeg' } as Upload,
  }

  it('should render the uploaded image', () => {
    render(component(uploaded))

    expect(document.querySelector('img')).toHaveAttribute('src', 'https://example.com/image.jpg')
  })

  it('should show the progress while uploading', () => {
    render(component(pending))

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(screen.getByText('image.jpg')).toBeInTheDocument()
  })

  it('should offer a retry after a failure', async () => {
    render(component(failed))

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledWith(failed)
  })

  it.each([pending, failed, uploaded])('should call onDelete when delete button is clicked', async attachment => {
    render(component(attachment))

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith(attachment)
  })
})
