import type {
  ApproveBody,
  Health,
  OfferDetail,
  OfferFilters,
  OffersPage,
  Source,
  Stats,
} from './types'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }

  /** Akcje z M3 zwracają 404/405, dopóki backend ich nie ma. */
  get isUnavailable() {
    return this.status === 404 || this.status === 405
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    })
  } catch {
    throw new ApiError(0, 'Brak połączenia z API')
  }
  if (!res.ok) throw new ApiError(res.status, `Błąd API (${res.status})`)
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

const post = (path: string, body?: unknown) =>
  request<void>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  })

export const api = {
  health: () => request<Health>('/healthz'),
  offers: (f: OfferFilters, cursor: string | null) => {
    const p = new URLSearchParams({ kind: f.kind, limit: '50' })
    if (f.status) p.set('status', f.status)
    if (f.min_score) p.set('min_score', String(f.min_score))
    if (cursor) p.set('cursor', cursor)
    return request<OffersPage>(`/offers?${p}`)
  },
  offer: (id: string) => request<OfferDetail>(`/offers/${encodeURIComponent(id)}`),
  sources: () => request<Source[]>('/sources'),
  stats: () => request<Stats>('/stats'),
  approve: (id: string, body: ApproveBody) =>
    post(`/offers/${encodeURIComponent(id)}/approve`, body),
  reject: (id: string) => post(`/offers/${encodeURIComponent(id)}/reject`),
  markApplied: (id: string) => post(`/offers/${encodeURIComponent(id)}/mark-applied`),
  setEnabled: (id: string, enabled: boolean) =>
    request<void>(`/sources/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    }),
  runSource: (id: string) => post(`/sources/${encodeURIComponent(id)}/run`),
}
