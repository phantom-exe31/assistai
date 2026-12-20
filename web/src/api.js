const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')

export async function call(path, { method = 'GET', body, token } = {}) {
  let r
  try {
    r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  } catch { throw new Error('Cannot reach the server. It may be starting up; wait a moment and try again.') }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(data.error || `Request failed (${r.status})`)
  return data
}
