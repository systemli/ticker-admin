export const ApiUrl = import.meta.env.TICKER_API_URL || '/api'

// The API returns attachment URLs relative to the site serving them, as
// /api/media/<file>. That resolves by itself with the default relative ApiUrl,
// but not when TICKER_API_URL points somewhere else.
export function mediaUrl(url: string): string {
  return url.startsWith('/api/') ? `${ApiUrl}${url.slice('/api'.length)}` : url
}

type StatusSuccess = 'success'
type StatusError = 'error'
type Status = StatusSuccess | StatusError

export interface ApiResponse<T> {
  data?: T
  status: Status
  error?: {
    code: number
    message: string
  }
}

function parseApiError(body: string): ApiResponse<never>['error'] {
  try {
    const error = JSON.parse(body)?.error
    return error?.message ? error : undefined
  } catch {
    return undefined
  }
}

export async function apiClient<T>(url: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, options)

    if (!response.ok) {
      const message = await response.text()
      const error = parseApiError(message)
      if (error) {
        return { status: 'error', error }
      }

      throw new Error(`HTTP error! status: ${response.status}, message: ${message}`)
    }

    const data: ApiResponse<T> = await response.json()

    if (data.status === 'error') {
      throw new Error(data.error?.message || 'Unknown error')
    }

    return data
  } catch (error) {
    return {
      status: 'error',
      error: {
        code: 500,
        message: (error as Error).message || 'Unknown error',
      },
    }
  }
}

export function apiHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

interface ApiCallParams<T> {
  onSuccess: (response: ApiResponse<T>) => void
  onError: (response: ApiResponse<T>) => void
  onFailure: (error: string) => void
}

export async function handleApiCall<T>(apiCall: Promise<ApiResponse<T>>, params: ApiCallParams<T>): Promise<void> {
  const { onSuccess, onError, onFailure } = params

  try {
    const response = await apiCall
    if (response.status === 'error') {
      onError(response)
    } else {
      onSuccess(response)
    }
  } catch (error) {
    onFailure(error instanceof Error ? error.message : String(error))
  }
}
