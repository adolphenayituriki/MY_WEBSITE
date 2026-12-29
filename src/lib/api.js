// Small fetch wrapper: returns the JSON body, or throws an Error carrying the
// server's message, the status code and any extra fields.
export async function api(path, { method = 'GET', body, ...options } = {}) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      ...options,
    })
  } catch {
    throw Object.assign(new Error('No connection. Check your internet and try again.'), { status: 0 })
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) {
    throw Object.assign(new Error(data?.error || 'The server did not respond correctly.'), {
      status: res.ok ? 502 : res.status,
      missing: data?.missing,
    })
  }
  return data
}

export function track(type, id) {
  if (new URLSearchParams(location.search).has('preview')) return
  if (type === 'view') {
    if (sessionStorage.getItem('counted')) return
    sessionStorage.setItem('counted', '1')
  }
  api('/track', { method: 'POST', body: { type, id }, keepalive: true }).catch(() => {})
}
