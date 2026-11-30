// shortcut: ręczne typy, przejść na openapi-typescript gdy API się ustabilizuje (M3)

export type OfferKind = 'freelance' | 'job'
export type SalaryPeriod = 'hour' | 'month' | 'fixed'

export type OfferStatus =
  | 'new'
  | 'filtered_out'
  | 'queued_for_scoring'
  | 'scored'
  | 'rejected'
  | 'approved'
  | 'submitted'
  | 'submit_failed'
  | 'applied_manually'
  | 'duplicate'
  | 'expired'

export interface Score {
  score: number
  worth_it: boolean
  est_hours: number | null
  suggested_price: number | null
  currency: string | null
  missing_skills: string[]
  red_flags: string[]
  reasoning: string
  draft: string
}

export interface Offer {
  id: string
  source_id: string
  external_id: string
  kind: OfferKind
  title: string
  description: string
  company: string | null
  budget_min: number | null
  budget_max: number | null
  currency: string | null
  salary_period: SalaryPeriod | null
  location: string | null
  remote: boolean | null
  url: string
  posted_at: string | null
  status: OfferStatus
  created_at: string
  score: Score | null
}

export interface Submission {
  id: string
  final_text: string
  price: number
  dry_run: boolean
  screenshot_path: string | null
  result: 'success' | 'failed'
  error: string | null
  created_at: string
}

export interface OfferDetail extends Offer {
  submissions: Submission[]
}

export interface OffersPage {
  items: Offer[]
  next_cursor: string | null
}

export interface OfferFilters {
  kind: OfferKind
  status?: OfferStatus
  min_score?: number
  source?: string
  q?: string
}

export interface Source {
  id: string
  kind: OfferKind
  enabled: boolean
  interval_minutes: number
  last_run_at: string | null
  last_success_at: string | null
  last_error: string | null
  consecutive_empty_runs: number
}

export interface Stats {
  offers_today: number
  offers_total: number
  ai_cost_today_usd: number
  ai_daily_budget_usd: number
  submitted_count: number
  success_rate: number | null
  per_source: { source_id: string; offers_today: number }[]
}

export interface Health {
  status: 'ok' | 'degraded'
  db: boolean
  version: string
}

export interface ApproveBody {
  final_text: string
  price: number
}
