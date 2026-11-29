const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function apiFetch(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text || `API error ${res.status}`)
  }
  return res.json()
}

export const meetingsApi = {
  list: () => apiFetch('/api/meetings'),
  create: (body) =>
    apiFetch('/api/meetings', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  loadSample: () =>
    apiFetch('/api/meetings/load-sample', {
      method: 'POST',
    }),
  delete: (id) =>
    apiFetch(`/api/meetings/${id}`, {
      method: 'DELETE',
    }),
  get: (id) => apiFetch(`/api/meetings/${id}`),
  summary: (id) => apiFetch(`/api/meetings/${id}/summary`),
  timeline: (id) => apiFetch(`/api/meetings/${id}/timeline`),
  chat: (meetingId, question, history = []) =>
    apiFetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ meeting_id: meetingId, question, history }),
    }),
  graph: (meetingId) =>
    apiFetch(`/api/graph?meeting_id=${meetingId || ''}`),
}