import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../components/Toast'
import { useDemo } from '../demo/DemoContext'
import { demoStore } from '../demo/store'
import { api, ApiError } from './client'
import type { ApproveBody, OfferFilters } from './types'

export const useHealth = () =>
  useQuery({ queryKey: ['health'], queryFn: api.health, refetchInterval: 30_000, retry: false })

export function useOffers(filters: OfferFilters) {
  const { demo } = useDemo()
  return useInfiniteQuery({
    queryKey: ['offers', demo, filters],
    queryFn: ({ pageParam }) =>
      demo ? Promise.resolve(demoStore.offers(filters)) : api.offers(filters, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
}

export function useOffer(id: string) {
  const { demo } = useDemo()
  return useQuery({
    queryKey: ['offer', demo, id],
    queryFn: () => {
      if (!demo) return api.offer(id)
      const offer = demoStore.offer(id)
      if (!offer) throw new ApiError(404, 'Nie znaleziono oferty')
      return offer
    },
  })
}

export function useSources() {
  const { demo } = useDemo()
  return useQuery({
    queryKey: ['sources', demo],
    queryFn: () => (demo ? demoStore.sources() : api.sources()),
  })
}

export function useStats() {
  const { demo } = useDemo()
  return useQuery({
    queryKey: ['stats', demo],
    queryFn: () => (demo ? demoStore.stats() : api.stats()),
  })
}

/** Mutacja: w demo działa na lokalnym stanie, inaczej woła API; 404/405 = akcja z M3. */
function useAction<V>(real: (v: V) => Promise<unknown>, local: (v: V) => void, done: string) {
  const { demo } = useDemo()
  const qc = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: async (v: V) => (demo ? local(v) : real(v)),
    onSuccess: () => {
      toast(done)
      return qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'health' })
    },
    onError: (e) =>
      toast(
        e instanceof ApiError && e.isUnavailable ? 'Ta akcja będzie dostępna w M3' : e.message,
        'error',
      ),
  })
}

export const useApprove = () =>
  useAction(
    ({ id, ...body }: ApproveBody & { id: string }) => api.approve(id, body),
    ({ id, ...body }) => demoStore.approve(id, body),
    'Oferta zatwierdzona (tryb DRY_RUN)',
  )

export const useReject = () =>
  useAction((id: string) => api.reject(id), demoStore.reject, 'Oferta odrzucona')

export const useMarkApplied = () =>
  useAction(
    (id: string) => api.markApplied(id),
    demoStore.markApplied,
    'Oznaczono jako zaaplikowane',
  )

export const useSetEnabled = () =>
  useAction(
    (v: { id: string; enabled: boolean }) => api.setEnabled(v.id, v.enabled),
    (v) => demoStore.setEnabled(v.id, v.enabled),
    'Zapisano ustawienie źródła',
  )

export const useRunSource = () =>
  useAction((id: string) => api.runSource(id), demoStore.runSource, 'Uruchomiono collector')
