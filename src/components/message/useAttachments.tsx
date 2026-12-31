import { useRef, useState } from 'react'
import { Ticker } from '../../api/Ticker'
import { postUploadApi, Upload } from '../../api/Upload'
import useAuth from '../../contexts/useAuth'

export interface Attachment {
  key: string
  name: string
  failed: boolean
  file?: File
  upload?: Upload
}

const useAttachments = (ticker: Ticker, initialUploads: Upload[]) => {
  const { token } = useAuth()
  const nextKey = useRef(0)
  const [attachments, setAttachments] = useState<Attachment[]>(() =>
    initialUploads.map(upload => ({ key: `upload-${upload.id}`, name: '', failed: false, upload }))
  )

  const update = (key: string, changes: Partial<Attachment>) => {
    setAttachments(prev => prev.map(attachment => (attachment.key === key ? { ...attachment, ...changes } : attachment)))
  }

  const upload = async (key: string, file: File) => {
    const formData = new FormData()
    formData.append('files', file)
    formData.append('ticker', ticker.id.toString())

    const response = await postUploadApi(token, formData)
    const uploaded = response.status === 'success' ? response.data?.uploads?.[0] : undefined
    update(key, { failed: uploaded === undefined, upload: uploaded })
  }

  // One request per file, so that a single failure does not affect the others
  const addFiles = (files: File[]) => {
    const added = files.map(file => ({ key: `file-${nextKey.current++}`, name: file.name, failed: false, file }))
    setAttachments(prev => prev.concat(added))
    added.forEach(({ key, file }) => void upload(key, file))
  }

  const retry = ({ key, file }: Attachment) => {
    if (!file) return

    update(key, { failed: false })
    void upload(key, file)
  }

  const remove = ({ key }: Attachment) => {
    setAttachments(prev => prev.filter(attachment => attachment.key !== key))
  }

  return {
    attachments,
    addFiles,
    retry,
    remove,
    clear: () => setAttachments([]),
    hasFailed: attachments.some(attachment => attachment.failed),
    isUploading: attachments.some(attachment => !attachment.upload && !attachment.failed),
  }
}

export default useAttachments
