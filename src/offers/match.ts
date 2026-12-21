import { normalUnitPrice, priceKeys, type Offer } from '../lib/prices'
import type { RawOffer } from './tjek'

/**
 * Kobler avisens varer til ingredienserne i pristabellen. "Hakket oksekød 8-12% 500 g"
 * bliver til nøgleordet "hakket oksekød" med en kilopris, som madplanen kan regne med.
 */

/** Varer der indeholder et nøgleord, men ikke er en råvare til aftensmaden */
const notIngredient = [
  'pålæg', 'chips', 'snack', 'slik', 'chokolade', 'kiks', 'kage', 'småkage', 'juice', 'saft', 'sodavand', 'energidrik',
  'foder', 'hundemad', 'kattemad', 'vaskemiddel', 'shampoo', 'tandpasta', 'smørbar', 'salami', 'leverpostej', 'nuggets',
  'færdigret', 'dressing', 'smoothie', 'proteinbar', 'müsli', 'cornflakes', 'is ', 'flødeis', 'yoghurtdrik', 'kakao',
  'bolsjer', 'lakrids', 'vingummi', 'tærte ', 'sandwich', 'wrap ', 'pizza ', 'frikadeller', 'postej', 'spegepølse',
  'rullepølse', 'hamburgerryg i skiver', 'babymad', 'grød', 'cider', 'kaffe', 'te ', 'creme brulee', 'dessert',
]

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const wordStart = new Map<string, RegExp>()
const re = (key: string) => {
  let r = wordStart.get(key)
  if (!r) {
    r = new RegExp(`(^|[^a-zæøå])${esc(key)}`, 'i')
    wordStart.set(key, r)
  }
  return r
}

/** Nøgleordet i pristabellen som avisens vare svarer til, eller undefined */
export function keyFor(title: string): string | undefined {
  const t = ` ${title.toLowerCase()} `
  if (notIngredient.some((w) => t.includes(w))) return undefined
  const key = priceKeys().find((k) => re(k).test(t))
  // "Chili sauce" og "pastasauce" er ikke chili eller pasta
  if (key && t.includes('sauce') && !key.includes('sauce')) return undefined
  return key
}

export interface MatchedOffer extends RawOffer {
  key: string
  /** Normalpris i samme enhed som unitPrice */
  normal?: number
  /** Hvor stor en del af normalprisen tilbuddet koster, fx 0.6 */
  ratio?: number
}

/** Kobl alle tilbud. Tilbud der ikke passer til en råvare, er ikke med. */
export function matchOffers(list: RawOffer[]): MatchedOffer[] {
  const out: MatchedOffer[] = []
  for (const o of list) {
    const key = keyFor(o.title)
    if (!key) continue
    const u = o.unitPrice
    const normal = u ? normalUnitPrice(key, u.per) : undefined
    const ratio = u && normal ? u.value / normal : undefined
    // Alt for billig eller dyr i forhold til normalprisen: nok en anden vare (fx en dåse i stedet for fersk)
    if (ratio != null && (ratio < 0.25 || ratio > 2.5)) continue
    out.push({ ...o, key, normal, ratio })
  }
  return out
}

/**
 * Tilbudspriser til madplanen: det bedste tilbud pr. vare, og kun hvis det er billigere end normalt.
 * Kun tilbud med en pris pr. kg, l eller stk regnes med, så mængderne i opskrifterne passer.
 */
export function toPriceOffers(matched: MatchedOffer[], chainName: (id: string) => string, today: string): Offer[] {
  const best = new Map<string, MatchedOffer>()
  for (const o of matched) {
    if (!o.unitPrice || o.unitPrice.per === 'pak' || o.ratio == null || o.ratio >= 0.97) continue
    if (o.validFrom && o.validFrom > today) continue
    if (o.validTo && o.validTo < today) continue
    const cur = best.get(o.key)
    if (!cur || o.ratio < (cur.ratio ?? 1)) best.set(o.key, o)
  }
  return [...best.values()].map((o) => ({
    match: o.key,
    price: o.unitPrice!.value,
    per: o.unitPrice!.per,
    store: chainName(o.chain),
    validTo: o.validTo,
    title: o.title,
    normal: o.normal,
  }))
}
