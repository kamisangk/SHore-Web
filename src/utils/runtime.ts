export function getApiBaseUrl() {
  const envBase = import.meta.env?.VITE_API_BASE_URL?.trim()
  if (envBase) {
    return envBase
  }

  if (typeof window !== 'undefined') {
    return window.location.origin
  }

  return 'http://127.0.0.1:8080'
}

export function buildWebSocketUrl(path: string, token?: string) {
  const base = import.meta.env?.VITE_WS_BASE_URL?.trim() || getApiBaseUrl()
  const url = new URL(path, base)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'

  if (token) {
    url.searchParams.set('token', token)
  }

  return url.toString()
}
