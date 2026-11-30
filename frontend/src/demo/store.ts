import type {
  ApproveBody,
  OfferDetail,
  OfferFilters,
  OffersPage,
  Source,
  Stats,
} from '../api/types'
import { demoOffers, demoSources } from './data'

// Stan demo żyje tylko w pamięci karty; odświeżenie strony przywraca dane początkowe.
let offers = demoOffers()
let sources = demoSources()

const startOfToday = () => new Date().setHours(0, 0, 0, 0)

const patchOffer = (id: string, patch: Partial<OfferDetail>) => {
  offers = offers.map((o) => (o.id === id ? { ...o, ...patch } : o))
}

export const demoStore = {
  offers(f: OfferFilters): OffersPage {
    const q = f.q?.toLowerCase()
    const items = offers.filter(
      (o) =>
        o.kind === f.kind &&
        (!f.status || o.status === f.status) &&
        (!f.min_score || (o.score?.score ?? 0) >= f.min_score) &&
        (!f.source || o.source_id === f.source) &&
        (!q || o.title.toLowerCase().includes(q)),
    )
    return { items, next_cursor: null }
  },
  offer: (id: string) => offers.find((o) => o.id === id),
  sources: (): Source[] => sources,
  stats(): Stats {
    const today = offers.filter((o) => new Date(o.created_at).getTime() >= startOfToday())
    const subs = offers.flatMap((o) => o.submissions)
    const ok = subs.filter((s) => s.result === 'success').length
    return {
      offers_today: today.length,
      offers_total: offers.length,
      ai_cost_today_usd: 0.42,
      ai_daily_budget_usd: 2,
      submitted_count: subs.length,
      success_rate: subs.length ? ok / subs.length : null,
      per_source: sources.map((s) => ({
        source_id: s.id,
        offers_today: today.filter((o) => o.source_id === s.id).length,
      })),
    }
  },
  approve(id: string, body: ApproveBody) {
    const offer = offers.find((o) => o.id === id)
    patchOffer(id, {
      status: 'submitted',
      submissions: [
        ...(offer?.submissions ?? []),
        {
          id: crypto.randomUUID(),
          final_text: body.final_text,
          price: body.price,
          dry_run: true,
          screenshot_path: null,
          result: 'success',
          error: null,
          created_at: new Date().toISOString(),
        },
      ],
    })
  },
  reject: (id: string) => patchOffer(id, { status: 'rejected' }),
  markApplied: (id: string) => patchOffer(id, { status: 'applied_manually' }),
  setEnabled(id: string, enabled: boolean) {
    sources = sources.map((s) => (s.id === id ? { ...s, enabled } : s))
  },
  runSource(id: string) {
    const now = new Date().toISOString()
    sources = sources.map((s) =>
      s.id === id ? { ...s, last_run_at: now, last_success_at: now, last_error: null } : s,
    )
  },
}
