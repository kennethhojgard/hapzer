import { useMemo } from 'react'
import { useData } from '../store'
import { chainPriceOffers, useOffers } from '../offers/offers'
import { chainName, storeChains } from '../offers/chains'
import { priceIngredient, withOffers, formatKr } from '../lib/prices'
import { cap } from '../lib/ingredients'
import { Icon } from './Icon'
import './household.css'

/** "Bedst at handle i …": hvilken af husstandens butikker der er billigst til indkøbslisten lige nu */
export function BestStoreCard() {
  const items = useData((d) => d.shopping)
  const stores = useData((d) => d.settings.stores)
  const s = useOffers()
  const ranking = useMemo(() => {
    const open = items.filter((i) => !i.checked)
    const chains = [...new Set(s.matched.map((o) => o.chain).filter((c): c is string => !!c && storeChains(stores).includes(c)))]
    return chains
      .map((chain) => {
        const offers = chainPriceOffers(chain)
        let saved = 0
        const names: string[] = []
        const keys: string[] = []
        withOffers(offers, () => {
          for (const it of open) {
            const p = priceIngredient({ name: it.name, amount: it.amount, unit: it.unit })
            if (p.onOffer && p.normal - p.price >= 1) {
              saved += p.normal - p.price
              // Én gang pr. tilbud, med varens navn fra listen
              if (!keys.includes(p.onOffer.match)) {
                keys.push(p.onOffer.match)
                names.push(cap(it.name))
              }
            }
          }
        })
        return { chain, saved, names }
      })
      .filter((x) => x.saved >= 5)
      .sort((a, b) => b.saved - a.saved)
  }, [items, stores, s.matched])

  if (!ranking.length) return null
  const [best, ...rest] = ranking
  return (
    <div className="panel best-store">
      <span className="best-store-icon">
        <Icon name="check" size={18} />
      </span>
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
