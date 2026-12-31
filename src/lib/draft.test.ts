import { Upload } from '../api/Upload'
import { clearDrafts, draftKey, loadDraft, saveDraft } from './draft'

describe('draft', () => {
  const draft = { message: 'Hello', uploads: [{ id: 1 } as Upload] }

  it('should load a saved draft only for the same user and ticker', () => {
    saveDraft(draftKey(1, 1), draft)

    expect(loadDraft(draftKey(1, 1))).toEqual(draft)
    expect(loadDraft(draftKey(1, 2))).toEqual({ message: '', uploads: [] })
    expect(loadDraft(draftKey(2, 1))).toEqual({ message: '', uploads: [] })
  })

  it('should remove an empty draft', () => {
    saveDraft(draftKey(1, 1), draft)
    saveDraft(draftKey(1, 1), { message: '', uploads: [] })

    expect(sessionStorage).toHaveLength(0)
  })

  it('should ignore invalid data', () => {
    sessionStorage.setItem(draftKey(1, 1), 'invalid')

    expect(loadDraft(draftKey(1, 1))).toEqual({ message: '', uploads: [] })
  })

  it('should clear drafts only', () => {
    saveDraft(draftKey(1, 1), draft)
    saveDraft(draftKey(1, 2), draft)
    sessionStorage.setItem('other', 'value')

    clearDrafts()

    expect(Object.keys(sessionStorage)).toEqual(['other'])
  })
})
