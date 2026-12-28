import type { ShoppingItem } from '../types'
import { storeChains } from '../offers/chains'
import { chainPriceOffers } from '../offers/offers'
import type { MatchedOffer } from '../offers/match'
import { cap } from './ingredients'
import { priceIngredient, withOffers } from './prices'

/** Hvor meget sparer tilbuddene på det, der står på indkøbslisten, i hver af husstandens butikker? Bedste først */
export function rankStores(items: ShoppingItem[], stores: { physical?: string[]; online?: string[] } | undefined, matched: MatchedOffer[]) {
  const open = items.filter((i) => !i.checked)
  const mine = storeChains(stores)
  const chains = [...new Set(matched.map((o) => o.chain).filter((c): c is string => !!c && mine.includes(c)))]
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
}
