import { normalUnitPrice, priceKeys, type Offer } from '../lib/prices'
import type { RawOffer } from './types'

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
  'rullepølse', 'babymad', 'grød', 'cider', 'kaffe', 'creme brulee', 'dessert', 'paneret', 'panerede',
  'coca cola', 'hugo', 'rosé', 'strepsils', 'grissini', 'crunch', 'marmelade', 'mysli', 'müsli', '(i skiver)', 'karry sild', 'jordbær i vin', 'cola zero', 'pepsi', 'faxe kondi', 'gravad', 'koldrøget', 'varmrøget', 'halehængt', 'indbagt', 'confiteret', 'farseret', 'stegt ', 'coca-cola', 'fanta', 'schweppes', 'tuborg squash', 'marked', 'risalamande',
]

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/**
 * Nøgleordet skal stå først i et ord, og resten af ordet må kun være en bøjning eller en
 * udskæring: "laksefilet" og "gulerødder" er med, "æbleskiver", "Lametta" og "kartoffelmel" er ikke.
 */
const SUFFIX = '(?:e|er|r|ne|erne|n|en|et|s|der|ler|fel)?(?:filet|fileter|stykke|stykker|steg|strimler|tern|kød)?'
const patterns = new Map<string, RegExp>()
const re = (key: string) => {
  let r = patterns.get(key)
  if (!r) {
    // "Asparges- kartofler" er kartofler, men "broccoli- eller blomkål" er broccoli
    r = new RegExp(`(^|[^a-zæøå])${esc(key)}${SUFFIX}($|[^a-zæøå-]|-(?=\\s*(?:eller|og)\\s))`, 'i')
    patterns.set(key, r)
  }
  return r
}

/** Nøgleordet i pristabellen som avisens vare svarer til, eller undefined */
export function keyFor(title: string): string | undefined {
  // "Tarteletter med høns i asparges": kun det før "med" og "i" er selve varen
  const head = ` ${title.toLowerCase().split(/\s(?:med|m\.|i|til|à)\s/)[0]} `
  if (notIngredient.some((w) => head.includes(w))) return undefined
  const key = priceKeys().find((k) => re(k).test(head))
  // Røget laks er ikke laks til aftensmaden
  if (key && /røget|røg /.test(head) && ['laks', 'torsk', 'makrel', 'sild', 'fisk'].includes(key)) return undefined
  // "Chili sauce" og "pastasauce" er ikke chili eller pasta
  if (key && head.includes('sauce') && !key.includes('sauce')) return undefined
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
export function toPriceOffers(matched: MatchedOffer[], chainName: (id?: string) => string, today: string): Offer[] {
  const best = new Map<string, MatchedOffer>()
  for (const o of matched) {
    if (!o.unitPrice || o.unitPrice.per === 'pak' || o.ratio == null || o.ratio >= 0.97) continue
    if (o.validFrom && o.validFrom > today) continue
    if (o.validTo && o.validTo < today) continue
    // Kød og fisk til under en tredjedel af normalprisen er nok en fejl i avisens mængde
    if ((o.normal ?? 0) >= 50 && o.ratio < 0.35) continue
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
    url: o.url,
  }))
}
