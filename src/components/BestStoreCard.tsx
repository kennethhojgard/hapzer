import { useMemo } from 'react'
import { useData } from '../store'
import { useOffers } from '../offers/offers'
import { chainName } from '../offers/chains'
import { StoreBadge } from './StoreBadge'
import { formatKr } from '../lib/prices'
import { rankStores } from '../lib/bestStore'
import './household.css'

/** "Bedst at handle i …": hvilken af husstandens butikker der er billigst til indkøbslisten lige nu */
export function BestStoreCard() {
  const items = useData((d) => d.shopping)
  const stores = useData((d) => d.settings.stores)
  const s = useOffers()
  const ranking = useMemo(() => rankStores(items, stores, s.matched), [items, stores, s.matched])

  if (!ranking.length) return null
  const [best, ...rest] = ranking
  return (
    <div className="panel best-store">
      <StoreBadge id={best.chain} size="large" />
      <div className="best-store-body">
        <strong>Bedst at handle i {chainName(best.chain)}</strong>
        <span className="subtle">
          Spar ca. {formatKr(best.saved)} på tilbud: {best.names.slice(0, 4).join(', ')}
          {best.names.length > 4 ? ' m.fl.' : ''}
        </span>
        {rest.length > 0 && <span className="subtle small">{rest.map((r) => `${chainName(r.chain)}: spar ca. ${formatKr(r.saved)}`).join(' · ')}</span>}
      </div>
    </div>
  )
}
