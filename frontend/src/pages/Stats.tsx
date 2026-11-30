import type { ReactNode } from 'react'
import { useStats } from '../api/hooks'
import { card, QueryBoundary, Skeleton } from '../components/ui'

const usd = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'USD' })

function Kpi({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={card}>
      <p className="text-xs text-zinc-400">{label}</p>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{children}</div>
    </div>
  )
}

export default function Stats() {
  const query = useStats()
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Statystyki</h1>
      <QueryBoundary
        query={query}
        skeleton={
          <div className="grid grid-cols-2 gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        }
      >
        {(s) => {
          const pct =
            s.ai_daily_budget_usd > 0 ? (s.ai_cost_today_usd / s.ai_daily_budget_usd) * 100 : 0
          const max = Math.max(1, ...s.per_source.map((p) => p.offers_today))
          return (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Kpi label="Oferty dzisiaj">{s.offers_today}</Kpi>
                <Kpi label="Wysłane">{s.submitted_count}</Kpi>
                <Kpi label="Skuteczność">
                  {s.success_rate === null ? '—' : `${Math.round(s.success_rate * 100)}%`}
                </Kpi>
                <Kpi label="Oferty łącznie">{s.offers_total}</Kpi>
              </div>

              <section className={card} aria-labelledby="cost-heading">
                <h2 id="cost-heading" className="text-xs text-zinc-400">
                  Koszt AI dzisiaj vs dzienny budżet
                </h2>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {usd.format(s.ai_cost_today_usd)} / {usd.format(s.ai_daily_budget_usd)}
                </p>
                <div
                  role="progressbar"
                  aria-labelledby="cost-heading"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.round(pct))}
                  className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-800"
                >
                  <div
                    className={`h-full ${pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-sky-500'}`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </section>

              <section className={card} aria-labelledby="src-heading">
                <h2 id="src-heading" className="font-semibold">
                  Oferty dzisiaj wg źródła
                </h2>
                {s.per_source.length === 0 ? (
                  <p className="mt-2 text-sm text-zinc-400">Brak danych.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-3">
                    {s.per_source.map((p) => (
                      <li key={p.source_id}>
                        <div className="flex justify-between text-sm">
                          <span>{p.source_id}</span>
                          <span className="tabular-nums">{p.offers_today}</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-sky-500"
                            style={{ width: `${(p.offers_today / max) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )
        }}
      </QueryBoundary>
    </div>
  )
}
