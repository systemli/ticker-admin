import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UploadButton from './UploadButton'

describe('UploadButton', () => {
  const onSelect = vi.fn()

  it('should render with aria-label', () => {
    render(<UploadButton disabled={false} onSelect={onSelect} />)

    expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument()
    expect(screen.getByLabelText('Upload', { selector: 'input' })).toHaveAttribute('accept', 'image/jpeg,image/png,image/gif')
  })

  it('should render disabled', () => {
    render(<UploadButton disabled={true} onSelect={onSelect} />)

    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled()
  })

  it('should pass on the selected files and reset the input', async () => {
    render(<UploadButton disabled={false} onSelect={onSelect} />)

    const file = new File(['image'], 'image.jpg', { type: 'image/jpeg' })
    const input = screen.getByLabelText<HTMLInputElement>('Upload', { selector: 'input' })
    await userEvent.upload(input, file)

    expect(onSelect).toHaveBeenCalledWith([file])
    expect(input.files).toHaveLength(0)
  })
})
