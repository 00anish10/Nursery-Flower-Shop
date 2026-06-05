import { useState, useEffect, useCallback } from 'react'

const API_BASE = '/api'

function generateSessionId(): string {
  const arr = new Uint8Array(16)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

function getOrCreateSessionId(): string {
  let id = sessionStorage.getItem('sessionId')
  if (!id) {
    id = generateSessionId()
    sessionStorage.setItem('sessionId', id)
  }
  return id
}

interface FetchState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const sessionId = getOrCreateSessionId()
  headers['X-Session-Id'] = sessionId
  return headers
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: { ...getAuthHeaders(), ...options.headers },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new ApiError(data.error || data.message || `Request failed (${res.status})`, res.status)
  }
  return data as T
}

export function useApi<T>(endpoint: string | null) {
  const [state, setState] = useState<FetchState<T>>({
    data: null,
    loading: !!endpoint,
    error: null,
  })

  const fetchData = useCallback(async () => {
    if (!endpoint) return
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await apiFetch<T>(endpoint)
      setState({ data, loading: false, error: null })
    } catch (err: any) {
      setState({ data: null, loading: false, error: err.message })
    }
  }, [endpoint])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { ...state, refetch: fetchData }
}

