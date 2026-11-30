import { Play } from 'lucide-react'
import { useRunSource, useSetEnabled, useSources } from '../api/hooks'
import type { Source } from '../api/types'
import { btnGhost, card, QueryBoundary, Skeleton } from '../components/ui'
import { formatRelative } from '../lib/format'

function SourceCard({ source }: { source: Source }) {
  const setEnabled = useSetEnabled()
  const run = useRunSource()
  const [state, tone] = !source.enabled
    ? ['Wyłączone', 'bg-zinc-800 text-zinc-300']
    : source.last_error
      ? ['Błąd', 'bg-red-950 text-red-300']
      : ['OK', 'bg-emerald-950 text-emerald-300']
  const rows: [string, string][] = [
    ['Ostatnie uruchomienie', formatRelative(source.last_run_at)],
    ['Ostatni sukces', formatRelative(source.last_success_at)],
    ['Puste przebiegi z rzędu', String(source.consecutive_empty_runs)],
    ['Interwał', `${source.interval_minutes} min`],
  ]
  return (
    <li className={`${card} flex flex-col gap-3`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{source.id}</h2>
          <p className="text-xs text-zinc-400">
            {source.kind === 'freelance' ? 'Freelance' : 'Etat'}
          </p>
        </div>
        <span className={`rounded-md px-2 py-1 text-xs ${tone}`}>{state}</span>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-zinc-400">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {source.last_error && (
        <p className="break-words rounded-lg bg-red-950/50 p-3 text-sm text-red-300">
          {source.last_error}
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            role="switch"
            className="size-5 accent-sky-500"
            checked={source.enabled}
            disabled={setEnabled.isPending}
            onChange={(e) => setEnabled.mutate({ id: source.id, enabled: e.target.checked })}
          />
          Włączone
        </label>
        <button
          type="button"
          className={btnGhost}
          disabled={run.isPending}
          onClick={() => run.mutate(source.id)}
        >
          <Play size={16} aria-hidden="true" />
          Uruchom teraz
        </button>
      </div>
    </li>
  )
}

export default function Sources() {
  const query = useSources()
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Źródła</h1>
      <QueryBoundary
        query={query}
        skeleton={
          <div className="flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-52" />
            <Skeleton className="h-52" />
          </div>
        }
      >
        {(sources) => (
          <ul className="grid gap-3 md:grid-cols-2">
            {sources.map((s) => (
              <SourceCard key={s.id} source={s} />
            ))}
          </ul>
        )}
      </QueryBoundary>
    </div>
  )
}
