import { useState } from 'react'
import { useOffers } from '../api/hooks'
import type { OfferKind, OfferStatus } from '../api/types'
import OfferCard from '../components/OfferCard'
import { btnGhost, EmptyState, ErrorState, input, Skeleton } from '../components/ui'
import { useDemo } from '../demo/DemoContext'
import { STATUS_LABELS } from '../lib/format'

const TABS: { kind: OfferKind; label: string }[] = [
  { kind: 'freelance', label: 'Freelance' },
  { kind: 'job', label: 'Etat' },
]

export default function Inbox() {
  const [kind, setKind] = useState<OfferKind>('freelance')
  const [status, setStatus] = useState<OfferStatus | ''>('')
  const [minScore, setMinScore] = useState(0)
  const { demo, setDemo } = useDemo()
  const offers = useOffers({ kind, status: status || undefined, min_score: minScore || undefined })

  // Sortowanie po score malejąco tylko w obrębie załadowanej listy.
  const items = (offers.data?.pages.flatMap((p) => p.items) ?? []).sort(
    (a, b) => (b.score?.score ?? -1) - (a.score?.score ?? -1),
  )

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label="Rodzaj ofert"
        className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-900 p-1"
      >
        {TABS.map((t) => (
          <button
            key={t.kind}
            role="tab"
            type="button"
            aria-selected={kind === t.kind}
            onClick={() => setKind(t.kind)}
            className={`min-h-11 rounded-lg text-sm font-medium ${
              kind === t.kind ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Status
          <select
            className={input}
            value={status}
            onChange={(e) => setStatus(e.target.value as OfferStatus | '')}
          >
            <option value="">Wszystkie</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Min. score: {minScore}
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="min-h-11 accent-sky-500"
          />
        </label>
      </div>

      {offers.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : offers.error ? (
        <ErrorState error={offers.error} onRetry={() => void offers.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="Brak ofert">
          <p>Nic tu jeszcze nie ma. Zmień filtry albo poczekaj na kolejny przebieg collectorów.</p>
          {!demo && (
            <button type="button" className={btnGhost} onClick={() => setDemo(true)}>
              Pokaż dane demonstracyjne
            </button>
          )}
        </EmptyState>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {items.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </ul>
          {offers.hasNextPage && (
            <button
              type="button"
              className={btnGhost}
              disabled={offers.isFetchingNextPage}
              onClick={() => void offers.fetchNextPage()}
            >
              Załaduj więcej
            </button>
          )}
        </>
      )}
    </div>
  )
}
