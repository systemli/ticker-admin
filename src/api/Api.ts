export const ApiUrl = import.meta.env.TICKER_API_URL || '/api'

// The API returns attachment URLs relative to the site serving them, as
// /api/media/<file>. That resolves by itself with the default relative ApiUrl,
// but not when TICKER_API_URL points somewhere else.
export function mediaUrl(url: string): string {
  return url.startsWith('/api/') ? `${ApiUrl}${url.slice('/api'.length)}` : url
}

// apiClient uses this code when the API could not be reached or did not answer properly
const NO_API_ANSWER = 500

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

export const UNAUTHORIZED_EVENT = 'ticker:unauthorized'

export async function apiClient<T>(url: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, options)

    if (response.status === 401) {
      // Tells the AuthProvider which token has been rejected
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: new Headers(options.headers).get('Authorization') }))
    }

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
      return { status: 'error', error: data.error?.message ? data.error : { code: NO_API_ANSWER, message: 'Unknown error' } }
    }

    return data
  } catch (error) {
    return {
      status: 'error',
      error: {
        code: NO_API_ANSWER,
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

export class ApiError extends Error {
  readonly code?: number

  constructor(error: ApiResponse<never>['error']) {
    super(error?.message ?? 'Unknown error')
    this.name = 'ApiError'
    this.code = error?.code
  }
}

/**
 * Turns an error response into a rejection. Query functions need this: TanStack Query
 * only retries and keeps the previous data when the query function throws.
 */
export async function throwOnError<T>(apiCall: Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  const response = await apiCall
  if (response.status === 'error') {
    throw new ApiError(response.error)
  }

  return response
}

export function isApiUnreachable(error: Error | null): boolean {
  return error instanceof ApiError && error.code === NO_API_ANSWER
}

export function shouldRetry(failureCount: number, error: Error): boolean {
  return failureCount < 3 && isApiUnreachable(error)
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
