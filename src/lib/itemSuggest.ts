import type { Recipe } from '../types'
import { STAPLE_CATALOG, stapleName } from './staples'

/** Alle varenavne fra opskrifter og basisvarer, de mest brugte først */
export function suggestPool(recipes: Recipe[]): string[] {
  const count = new Map<string, number>()
  const put = (raw: string, w: number) => {
    const n = raw.toLowerCase().split(/[,(]/)[0].replace(/\s+/g, ' ').trim()
    if (n.length < 2 || n.length > 30 || /\d|\beller\b|\brester?\b|\bvand\b$|\bi alt\b/.test(n)) return
    count.set(n, (count.get(n) ?? 0) + w)
  }
  for (const r of recipes) for (const i of r.ingredients) if (!i.leftover) put(i.name, 1)
  for (const s of STAPLE_CATALOG) put(stapleName(s.line), 5)
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n)
}

/** Forslag til det, der skrives: navne der starter med teksten først, så navne hvor et ord starter med den */
export function suggestItems(pool: string[], query: string, max = 6): string[] {
  const q = query.toLowerCase().trim()
  if (q.length < 2) return []
  const starts = pool.filter((n) => n.startsWith(q))
  const words = pool.filter((n) => !n.startsWith(q) && (n.includes(' ' + q) || n.includes('-' + q)))
  const inside = q.length >= 3 ? pool.filter((n) => !n.startsWith(q) && !words.includes(n) && n.includes(q)) : []
  return [...starts, ...words, ...inside].filter((n) => n !== q).slice(0, max)
}
