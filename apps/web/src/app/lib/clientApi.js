export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001/v1'
const AUTH_TOKEN = process.env.NEXT_PUBLIC_AUTH_TOKEN || ''

const buildHeaders = (extra = {}) => {
  const headers = { ...extra }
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

export async function get(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'GET',
    headers: buildHeaders(),
  })
  if (!res.ok) {
    let message = ''
    try {
      const data = await res.json()
      if (Array.isArray(data?.message)) message = data.message.join(' ')
      else if (data?.message) message = data.message
      else message = JSON.stringify(data)
    } catch (e) {
      message = await res.text()
    }
    throw new Error(message || 'Error')
  }
  return unwrap(res)
}

export async function post(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    let message = ''
    try {
      const data = await res.json()
      if (Array.isArray(data?.message)) message = data.message.join(' ')
      else if (data?.message) message = data.message
      else message = JSON.stringify(data)
    } catch (e) {
      message = await res.text()
    }
    throw new Error(message || 'Error')
  }

  return unwrap(res)
}

export async function patch(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'PATCH',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    let message = ''
    try {
      const data = await res.json()
      if (Array.isArray(data?.message)) message = data.message.join(' ')
      else if (data?.message) message = data.message
      else message = JSON.stringify(data)
    } catch (e) {
      message = await res.text()
    }
    throw new Error(message || 'Error')
  }

  return unwrap(res)
}
