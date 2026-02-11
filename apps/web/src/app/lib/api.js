const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001/v1'
const AUTH_TOKEN = process.env.NEXT_PUBLIC_AUTH_TOKEN || ''

const buildHeaders = () => {
  const headers = {}
  if (AUTH_TOKEN) headers.Authorization = `Bearer ${AUTH_TOKEN}`
  return headers
}

const unwrap = async (res) => {
  const data = await res.json()
  if (data && typeof data === 'object' && 'success' in data && 'data' in data) {
    return data.data
  }
  return data
}

export async function api(path) {
  const res = await fetch(`${API_BASE}${path}`, { cache: 'no-store', headers: buildHeaders() })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API ${path} failed: ${res.status} ${text}`)
  }
  return unwrap(res)
}
