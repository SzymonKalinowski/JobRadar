import { AlertTriangle, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import type { OfferStatus } from '../api/types'
import { STATUS_LABELS } from '../lib/format'

export const btn =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'
export const btnPrimary = `${btn} border-sky-600 bg-sky-600 text-white hover:bg-sky-500`
export const btnGhost = `${btn} border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800`
export const card = 'rounded-xl border border-zinc-800 bg-zinc-900 p-4'
export const input =
  'min-h-11 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100'

export function ScoreBadge({ score }: { score: number | null }) {
  if (score === null)
    return (
      <span className="rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-300">brak oceny</span>
    )
  const tone =
    score >= 80
      ? 'bg-emerald-950 text-emerald-300 ring-emerald-700'
      : score >= 60
        ? 'bg-amber-950 text-amber-300 ring-amber-700'
        : 'bg-red-950 text-red-300 ring-red-700'
  return (
    <span
      className={`rounded-md px-2 py-1 text-sm font-semibold tabular-nums ring-1 ${tone}`}
      aria-label={`Ocena AI: ${score} na 100`}
    >
      {score}
    </span>
  )
}

export function StatusBadge({ status }: { status: OfferStatus }) {
  return (
    <span className="rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
      {STATUS_LABELS[status]}
    </span>
  )
}

export function Skeleton({ className = 'h-24' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-zinc-900 ${className}`} aria-hidden="true" />
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div role="alert" className={`${card} flex flex-col items-start gap-3 border-red-900`}>
      <p className="flex items-center gap-2 font-medium text-red-300">
        <AlertTriangle size={18} aria-hidden="true" />
        Nie udało się wczytać danych
      </p>
      <p className="text-sm text-zinc-400">{error.message}</p>
      <button type="button" className={btnGhost} onClick={onRetry}>
        <RefreshCw size={16} aria-hidden="true" />
        Spróbuj ponownie
      </button>
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-700 px-6 py-12 text-center">
      <p className="text-lg font-medium">{title}</p>
      <div className="flex max-w-sm flex-col items-center gap-4 text-sm text-zinc-400">
        {children}
      </div>
    </div>
  )
}

/** Wspólny szkielet stanów zapytania: ładowanie, błąd, dane. */
export function QueryBoundary<T>({
  query,
  skeleton,
  children,
}: {
  query: { data: T | undefined; error: Error | null; isPending: boolean; refetch: () => unknown }
  skeleton: ReactNode
  children: (data: T) => ReactNode
}) {
  if (query.isPending) return <>{skeleton}</>
  if (query.error || query.data === undefined)
    return (
      <ErrorState
        error={query.error ?? new Error('Brak danych')}
        onRetry={() => void query.refetch()}
      />
    )
  return <>{children(query.data)}</>
}
