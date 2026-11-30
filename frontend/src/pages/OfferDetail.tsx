import { ArrowLeft, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApprove, useMarkApplied, useOffer, useReject } from '../api/hooks'
import type { OfferDetail as OfferDetailData } from '../api/types'
import {
  btnGhost,
  btnPrimary,
  card,
  input,
  QueryBoundary,
  ScoreBadge,
  Skeleton,
  StatusBadge,
} from '../components/ui'
import { formatBudget, formatDateTime, formatMoney, isFinal } from '../lib/format'

function Chips({ items, tone }: { items: string[]; tone: string }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-2">
      {items.map((i) => (
        <li key={i} className={`rounded-md px-2 py-1 text-xs ${tone}`}>
          {i}
        </li>
      ))}
    </ul>
  )
}

function Detail({ offer }: { offer: OfferDetailData }) {
  const { score } = offer
  const [text, setText] = useState(score?.draft ?? '')
  const [price, setPrice] = useState(score?.suggested_price?.toString() ?? '')
  const approve = useApprove()
  const reject = useReject()
  const markApplied = useMarkApplied()
  const locked = isFinal(offer.status)
  const priceNum = Number(price)
  const canApprove =
    text.trim() !== '' && price !== '' && Number.isFinite(priceNum) && priceNum >= 0

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/"
        className="flex min-h-11 items-center gap-2 text-sm text-zinc-400 hover:text-white"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Wróć do Inboxa
      </Link>

      <section className={card}>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-lg font-semibold leading-snug">{offer.title}</h1>
          <ScoreBadge score={score?.score ?? null} />
        </div>
        <p className="mt-1 text-sm text-zinc-400">
          {offer.source_id}
          {offer.company ? ` · ${offer.company}` : ''}
          {offer.location ? ` · ${offer.location}` : ''}
          {offer.remote ? ' · zdalnie' : ''}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{formatBudget(offer)}</span>
          <StatusBadge status={offer.status} />
        </div>
        {/* RULES A7: opis jako zwykły tekst, nigdy HTML */}
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-200">
          {offer.description}
        </p>
        <a
          href={offer.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnGhost} mt-4 w-full sm:w-auto`}
        >
          <ExternalLink size={16} aria-hidden="true" />
          Otwórz oryginał
        </a>
      </section>

      {score && (
        <section className={`${card} flex flex-col gap-3`} aria-labelledby="ai-heading">
          <h2 id="ai-heading" className="font-semibold">
            Ocena AI
          </h2>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <dt className="text-xs text-zinc-400">Score</dt>
              <dd className="font-medium">{score.score}/100</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Szac. godziny</dt>
              <dd className="font-medium">{score.est_hours ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Sugerowana cena</dt>
              <dd className="font-medium">
                {score.suggested_price !== null
                  ? formatMoney(score.suggested_price, score.currency)
                  : '—'}
              </dd>
            </div>
          </dl>
          <p className="text-sm text-zinc-300">{score.reasoning}</p>
          {score.missing_skills.length > 0 && (
            <div>
              <h3 className="text-xs text-zinc-400">Brakujące skille</h3>
              <Chips items={score.missing_skills} tone="bg-zinc-800 text-zinc-200" />
            </div>
          )}
          {score.red_flags.length > 0 && (
            <div>
              <h3 className="text-xs text-zinc-400">Red flags</h3>
              <Chips items={score.red_flags} tone="bg-red-950 text-red-300" />
            </div>
          )}
        </section>
      )}

      <section className={`${card} flex flex-col gap-3`} aria-labelledby="draft-heading">
        <h2 id="draft-heading" className="font-semibold">
          {offer.kind === 'freelance' ? 'Szkic oferty' : 'Szkic listu motywacyjnego'}
        </h2>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Treść
          <textarea
            className={`${input} min-h-48 py-2 leading-relaxed`}
            value={text}
            disabled={locked}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {offer.kind === 'freelance' && (
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Cena{offer.currency ? ` (${offer.currency})` : ''}
            <input
              className={input}
              type="number"
              inputMode="decimal"
              min={0}
              value={price}
              disabled={locked}
              onChange={(e) => setPrice(e.target.value)}
            />
          </label>
        )}
        <p className="rounded-lg border border-amber-900 bg-amber-950/50 p-3 text-xs text-amber-200">
          Wysyłka oferty wymaga Twojego ręcznego zatwierdzenia. Domyślnie działa tryb DRY_RUN:
          formularz jest wypełniany, ale nic nie jest naprawdę wysyłane.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          {offer.kind === 'freelance' && (
            <button
              type="button"
              className={btnPrimary}
              disabled={locked || !canApprove || approve.isPending}
              onClick={() => approve.mutate({ id: offer.id, final_text: text, price: priceNum })}
            >
              Zatwierdź i wyślij
            </button>
          )}
          {offer.kind === 'job' && (
            <button
              type="button"
              className={btnPrimary}
              disabled={locked || markApplied.isPending}
              onClick={() => markApplied.mutate(offer.id)}
            >
              Oznacz jako zaaplikowane
            </button>
          )}
          <button
            type="button"
            className={btnGhost}
            disabled={locked || reject.isPending}
            onClick={() => reject.mutate(offer.id)}
          >
            Odrzuć
          </button>
        </div>
      </section>

      {offer.submissions.length > 0 && (
        <section className={`${card} flex flex-col gap-3`} aria-labelledby="sub-heading">
          <h2 id="sub-heading" className="font-semibold">
            Historia wysyłek
          </h2>
          <ul className="flex flex-col gap-3">
            {offer.submissions.map((s) => (
              <li key={s.id} className="rounded-lg bg-zinc-950 p-3 text-sm">
                <p className="text-xs text-zinc-400">
                  {formatDateTime(s.created_at)} · {s.result === 'success' ? 'sukces' : 'błąd'}
                  {s.dry_run ? ' · DRY_RUN' : ''} · {formatMoney(s.price, offer.currency)}
                </p>
                {s.error && <p className="mt-1 text-red-300">{s.error}</p>}
                <p className="mt-1 whitespace-pre-wrap break-words text-zinc-300">{s.final_text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export default function OfferDetailPage() {
  const { id = '' } = useParams()
  const query = useOffer(id)
  return (
    <QueryBoundary query={query} skeleton={<Skeleton className="h-96" />}>
      {(offer) => <Detail key={offer.id} offer={offer} />}
    </QueryBoundary>
  )
}
