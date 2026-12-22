import { priceKeys } from './prices'
import { STAPLE_CATALOG, stapleName } from './staples'

/**
 * "Smid tandpasta, mælk og 2 l juice på indkøbslisten" → ["tandpasta", "mælk", "2 l juice"]
 */
export function splitItems(text: string): string[] {
  const t = text
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/^(hej\s+)?(hapzer[,\s]+)?/, '')
    .replace(/^(smid|sæt|skriv|tilføj|læg|put)\s+/, '')
    .replace(/\s+(på|til|i)\s+(min\s+|vores\s+|den\s+)?(indkøbs)?liste(n)?$/, '')
    .replace(/\s+(på|til)\s+(indkøb|listen)$/, '')
  return t
    .split(/\s*,\s*|\s+og\s+|\s+plus\s+|\n/)
    .map((s) => s.trim().replace(/^(noget|nogle|lidt)\s+/, ''))
    .flatMap(splitRun)
    .map((s) => s.replace(/^(en|et|to|tre|fire|fem|seks|syv|otte|ni|ti|halv|halvanden)\s+(?=\S)/, (w) => WORD_NUM[w.trim()] + ' '))
    .filter((s) => s.length > 1)
}

const WORD_NUM: Record<string, string> = { en: '1', et: '1', to: '2', tre: '3', fire: '4', fem: '5', seks: '6', syv: '7', otte: '8', ni: '9', ti: '10', halv: '0,5', halvanden: '1,5' }
const NUM = /^(\d+([.,]\d+)?|en|et|to|tre|fire|fem|seks|syv|otte|ni|ti|halv|halvanden)$/
const UNIT = /^(l|liter|kg|kilo|g|gram|ml|dl|pakke|pakker|pk|pose|poser|dåse|dåser|stk|styk|bakke|bakker|glas|flaske|flasker|net|bundt|rulle|ruller|tube|bæger)$/

let dict: Set<string> | undefined
const known = () =>
  (dict ??= new Set([...priceKeys(), ...STAPLE_CATALOG.map((x) => stapleName(x.line))].map((k) => k.toLowerCase())))

/** Er ordene en vare vi kender, evt. i flertal: "bananer" → banan, "æblerne" → æble */
const isFood = (words: string[]) => {
  const w = words.join(' ')
  const k = known()
  if (k.has(w)) return true
  for (const end of ['er', 'r', 'e', 'en', 'et', 'erne', 'ne', 's']) if (w.endsWith(end) && k.has(w.slice(0, -end.length))) return true
  return [...k].some((key) => key.length >= 4 && (w === key + 'er' || w === key + 'e'))
}

/**
 * Tale har sjældent kommaer: "tandpasta mælk æg" → ["tandpasta", "mælk", "æg"].
 * Deles kun, hvis hele stykket kan dækkes af kendte varer (evt. med mængde foran),
 * ellers beholdes det samlet, fx "hakket oksekød" eller noget vi ikke kender
 */
function splitRun(chunk: string): string[] {
  const words = chunk.split(/\s+/).filter(Boolean)
  if (words.length < 2) return [chunk]
  // best[i] = færrest varer, der dækker words[0..i)
  const best: (string[] | undefined)[] = [[]]
  for (let i = 0; i < words.length; i++) {
    const prev = best[i]
    if (!prev) continue
    let j = i
    if (NUM.test(words[j])) j++
    if (j < words.length && UNIT.test(words[j])) j++
    for (let end = j + 1; end <= Math.min(words.length, j + 3); end++) {
      if (!isFood(words.slice(j, end))) continue
      const cand = [...prev, words.slice(i, end).join(' ')]
      if (!best[end] || best[end]!.length > cand.length) best[end] = cand
    }
  }
  return best[words.length] ?? [chunk]
}
