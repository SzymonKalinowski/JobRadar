import type { Offer, OfferStatus, SalaryPeriod } from '../api/types'

export const STATUS_LABELS: Record<OfferStatus, string> = {
  new: 'Nowa',
  filtered_out: 'Odfiltrowana',
  queued_for_scoring: 'W kolejce do oceny',
  scored: 'Oceniona',
  rejected: 'Odrzucona',
  approved: 'Zatwierdzona',
  submitted: 'Wysłana',
  submit_failed: 'Błąd wysyłki',
  applied_manually: 'Zaaplikowano ręcznie',
  duplicate: 'Duplikat',
  expired: 'Wygasła',
}

/** Oferty, na których nie ma już czego robić (odrzucenie, wysyłka, aplikacja). */
export const isFinal = (s: OfferStatus) =>
  s === 'rejected' || s === 'submitted' || s === 'applied_manually'

const PERIODS: Record<SalaryPeriod, string> = { hour: ' / godz.', month: ' / mies.', fixed: '' }

const num = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 })

export const formatMoney = (v: number, currency: string | null) =>
  `${num.format(v)}${currency ? ` ${currency}` : ''}`

export function formatBudget(o: Offer): string {
  const { budget_min: min, budget_max: max, currency, salary_period: period } = o
  if (min === null && max === null) return 'Brak widełek'
  const range =
    min !== null && max !== null && min !== max
      ? `${num.format(min)} – ${formatMoney(max, currency)}`
      : formatMoney((min ?? max) as number, currency)
  return range + (period ? PERIODS[period] : '')
}

const rtf = new Intl.RelativeTimeFormat('pl', { numeric: 'auto' })

export function formatRelative(iso: string | null): string {
  if (!iso) return 'nigdy'
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000)
  const abs = Math.abs(minutes)
  if (abs < 60) return rtf.format(minutes, 'minute')
  if (abs < 60 * 24) return rtf.format(Math.round(minutes / 60), 'hour')
  return rtf.format(Math.round(minutes / 1440), 'day')
}

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })
