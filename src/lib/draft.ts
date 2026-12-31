import { Upload } from '../api/Upload'

export interface Draft {
  message: string
  uploads: Upload[]
}

const PREFIX = 'draft:'
const emptyDraft: Draft = { message: '', uploads: [] }

// Drafts can be sensitive. In contrast to localStorage, sessionStorage does not outlive the tab.
export function draftKey(userId: number | undefined, tickerId: number): string {
  return `${PREFIX}${userId}:${tickerId}`
}

export function loadDraft(key: string): Draft {
  try {
    return { ...emptyDraft, ...JSON.parse(sessionStorage.getItem(key) ?? '{}') }
  } catch {
    return emptyDraft
  }
}

export function saveDraft(key: string, draft: Draft): void {
  try {
    if (draft.message === '' && draft.uploads.length === 0) {
      sessionStorage.removeItem(key)
    } else {
      sessionStorage.setItem(key, JSON.stringify(draft))
    }
  } catch {
    // Writing a message has to work without storage, too
  }
}

export function clearDrafts(): void {
  try {
    Object.keys(sessionStorage)
      .filter(key => key.startsWith(PREFIX))
      .forEach(key => sessionStorage.removeItem(key))
  } catch {
    // Without storage there are no drafts
  }
}
