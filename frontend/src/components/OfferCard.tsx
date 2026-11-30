import { ExternalLink, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useReject } from '../api/hooks'
import type { Offer } from '../api/types'
import { formatBudget, isFinal } from '../lib/format'
import { btnGhost, card, ScoreBadge, StatusBadge } from './ui'

export default function OfferCard({ offer }: { offer: Offer }) {
  const reject = useReject()
  return (
    <li className={`${card} relative`}>
      <div className="flex items-start justify-between gap-3">
        <Link
          to={`/offers/${offer.id}`}
          className="font-medium leading-snug hover:text-sky-400 after:absolute after:inset-0"
        >
          {offer.title}
        </Link>
        <ScoreBadge score={offer.score?.score ?? null} />
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        {offer.source_id}
        {offer.company ? ` · ${offer.company}` : ''}
        {offer.location ? ` · ${offer.location}` : ''}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{formatBudget(offer)}</span>
        <StatusBadge status={offer.status} />
      </div>
      <div className="relative z-10 mt-3 flex gap-2">
        <a
          href={offer.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnGhost} flex-1`}
        >
          <ExternalLink size={16} aria-hidden="true" />
          Otwórz
        </a>
        <button
          type="button"
          className={`${btnGhost} flex-1`}
          disabled={isFinal(offer.status) || reject.isPending}
          onClick={() => reject.mutate(offer.id)}
        >
          <X size={16} aria-hidden="true" />
          Odrzuć
        </button>
      </div>
    </li>
  )
}
