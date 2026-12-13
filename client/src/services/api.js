const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'skyway_token'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage errors in private browsing mode.
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  const authToken = token ?? getStoredToken()
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Unable to reach the SKYWAY server. Please check that the backend is running.')
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`)
    error.status = response.status
    error.details = data?.details
    throw error
  }

  return data
}

function toQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }
  const str = search.toString()
  return str ? `?${str}` : ''
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  me: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/me', { method: 'PATCH', body: payload }),
  changePassword: (payload) => request('/auth/password', { method: 'PATCH', body: payload }),
  listUsers: () => request('/auth/users'),
}

export const flightsApi = {
  list: (params) => request(`/flights${toQuery(params)}`),
  get: (id) => request(`/flights/${id}`),
  create: (payload) => request('/flights', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/flights/${id}`, { method: 'PATCH', body: payload }),
  remove: (id, force = false) => request(`/flights/${id}${force ? '?force=true' : ''}`, { method: 'DELETE' }),
  listReviews: (flightId) => request(`/flights/${flightId}/reviews`),
  createReview: (flightId, payload) => request(`/flights/${flightId}/reviews`, { method: 'POST', body: payload }),
}

export const bookingsApi = {
  list: (params) => request(`/bookings${toQuery(params)}`),
  get: (idOrRef) => request(`/bookings/${idOrRef}`),
  create: (payload) => request('/bookings', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/bookings/${id}`, { method: 'PATCH', body: payload }),
  cancel: (id, permanent = false) =>
    request(`/bookings/${id}${permanent ? '?permanent=true' : ''}`, { method: 'DELETE' }),
}

export const destinationsApi = {
  list: (params) => request(`/destinations${toQuery(params)}`),
  get: (idOrSlug) => request(`/destinations/${idOrSlug}`),
  create: (payload) => request('/destinations', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/destinations/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/destinations/${id}`, { method: 'DELETE' }),
}

export const reviewsApi = {
  update: (id, payload) => request(`/reviews/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/reviews/${id}`, { method: 'DELETE' }),
}

export const supportApi = {
  messages: (roomId) => request(`/support/messages${toQuery({ roomId })}`),
  rooms: () => request('/support/rooms'),
}

export const healthApi = {
  check: () => request('/health'),
}
