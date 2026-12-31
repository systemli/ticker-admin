import { apiClient, apiHeaders, ApiResponse, handleApiCall, mediaUrl } from './Api'

describe('mediaUrl', () => {
  it('passes through relative attachment URLs', () => {
    // ApiUrl is the relative default in tests.
    expect(mediaUrl('/api/media/uuid.jpg')).toEqual('/api/media/uuid.jpg')
  })

  it('leaves anything else alone', () => {
    expect(mediaUrl('https://cdn.example.org/media/uuid.jpg')).toEqual('https://cdn.example.org/media/uuid.jpg')
  })
})

describe('apiClient', () => {
  beforeEach(() => {
    fetchMock.resetMocks()
  })

  it('should return data on success', async () => {
    const data = { status: 'success', data: { features: { telegramEnabled: true } } }
    fetchMock.mockResponseOnce(JSON.stringify(data))
    const response = await apiClient('/admin/features', { headers: apiHeaders('token') })
    expect(response).toEqual(data)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/admin/features', { headers: apiHeaders('token') })
  })

  it('should throw error on non-200 status', async () => {
    const data = { status: 'error', error: { code: 500, message: 'Internal Server Error' } }
    fetchMock.mockResponseOnce(JSON.stringify(data))
    const response = await apiClient('/admin/features', { headers: apiHeaders('token') })
    expect(response).toEqual(data)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/admin/features', { headers: apiHeaders('token') })
  })

  it('should return the error of the API on non-200 status', async () => {
    const data = { data: null, status: 'error', error: { code: 1000, message: 'website already in use by another ticker' } }
    fetchMock.mockResponseOnce(JSON.stringify(data), { status: 400 })
    const response = await apiClient('/admin/tickers/1/websites', { headers: apiHeaders('token') })
    expect(response).toEqual({ status: 'error', error: data.error })
  })

  it.each(['Bad Gateway', 'null', '{"status":"error"}'])('should return a generic error on non-200 status with body "%s"', async body => {
    fetchMock.mockResponseOnce(body, { status: 502 })
    const response = await apiClient('/admin/features', { headers: apiHeaders('token') })
    expect(response).toEqual({ status: 'error', error: { code: 500, message: `HTTP error! status: 502, message: ${body}` } })
  })

  it('should throw error on network error', async () => {
    fetchMock.mockReject(new Error('Network error'))
    const response = await apiClient('/admin/features', { headers: apiHeaders('token') })
    expect(response).toEqual({ status: 'error', error: { code: 500, message: 'Network error' } })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/admin/features', { headers: apiHeaders('token') })
  })
})

describe('handleApiCall', async () => {
  const onSuccess = vi.fn()
  const onError = vi.fn()
  const onFailure = vi.fn()

  beforeEach(() => {
    onSuccess.mockClear()
    onError.mockClear()
    onFailure.mockClear()
  })

  it('should call onSuccess on success', async () => {
    const apiCall = Promise.resolve({ status: 'success' } as ApiResponse<unknown>)
    await handleApiCall(apiCall, { onSuccess, onError, onFailure })
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()
    expect(onFailure).not.toHaveBeenCalled()
  })

  it('should call onError on error', async () => {
    const apiCall = Promise.resolve({ status: 'error' } as ApiResponse<unknown>)
    await handleApiCall(apiCall, { onSuccess, onError, onFailure })
    expect(onSuccess).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onFailure).not.toHaveBeenCalled()
  })

  it('should call onFailure with error message when an Error is thrown', async () => {
    const apiCall = Promise.reject(new Error('Network error'))
    await handleApiCall(apiCall, { onSuccess, onError, onFailure })
    expect(onSuccess).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    expect(onFailure).toHaveBeenCalledWith('Network error')
  })

  it('should call onFailure with stringified value for non-Error throws', async () => {
    const apiCall = Promise.reject('string error')
    await handleApiCall(apiCall, { onSuccess, onError, onFailure })
    expect(onSuccess).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    expect(onFailure).toHaveBeenCalledWith('string error')
  })
})
