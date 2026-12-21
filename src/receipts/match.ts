import { priceKeys } from '../lib/prices'

/**
 * Find varen i Hapzers prisliste ud fra teksten på bonen. Bonerne forkorter meget
 * ("HK. OKSEK. 8-12%", "KYL.BRYST"), så vi retter de typiske forkortelser og
 * sammenligner ord for ord på begyndelsen af ordene.
 */
const ABBR: [RegExp, string][] = [
  [/\bkyl+(?:ing)?\.?\s*bryst/g, 'kyllingebryst'],
  [/\bhk\b\.?/g, 'hakket '],
  [/\bhakk?\b\.?/g, 'hakket '],
  [/\bkyl+\b\.?/g, 'kylling '],
  [/\bkyll\b\.?/g, 'kylling '],
  [/\bsv\b\.?/g, 'svine'],
  [/\boks\b\.?/g, 'okse '],
  [/\bøko(?:l|logisk)?\b\.?/g, ' '],
  [/\bdansk\b/g, ' '],
  [/\bfrisk\b/g, ' '],
  [/\bletmælk|minimælk|skummetmælk|sødmælk|kærnemælk\b/g, 'mælk'],
  [/\bpiskefl\b\.?/g, 'piskefløde'],
  [/\bcherry\s*tom\b\.?/g, 'cherrytomater'],
  [/\bspagh\b\.?/g, 'spaghetti'],
  [/\bkart\b\.?/g, 'kartofler'],
  [/\bguler\b\.?/g, 'gulerod'],
  [/\bgulerod|gulerødder\b/g, 'gulerød'],
  [/\bløg\s*gule?\b/g, 'løg'],
]

const words = (s: string) => s.split(/[^a-zæøå]+/).filter((w) => w.length >= 2)

export const normalizeReceiptText = (text: string) => {
  let t = ` ${text.toLowerCase()} `
  for (const [re, to] of ABBR) t = t.replace(re, to)
  return t.replace(/\d+([.,]\d+)?\s*(kg|g|gr|l|ltr|cl|ml|stk|%)?/g, ' ').replace(/\s+/g, ' ').trim()
}

const prefixMatch = (token: string, word: string) =>
  token.length >= 4 && word.length >= 4 && (word.startsWith(token) || token.startsWith(word.slice(0, Math.min(word.length, 5))))

/** Nøgleordet i prislisten (fx "hakket oksekød") eller undefined */
export function matchPriceKey(text: string): string | undefined {
  const t = normalizeReceiptText(text)
  if (!t) return undefined
  const keys = priceKeys()
  const direct = keys.find((k) => t.includes(k))
  if (direct) return direct
  const tokens = words(t)
  return keys.find((k) => {
    const kw = words(k)
    return kw.length > 0 && kw.every((w) => tokens.some((tok) => tok === w || prefixMatch(tok, w)))
  })
}
