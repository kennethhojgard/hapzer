import type { Recipe } from '../types'

/**
 * Forarbejde, der skal laves dagen før eller mange timer før, fx "læg linserne
 * i blød natten over" eller "læg kødet i marinaden mindst 2 timer".
 * Selve tilberedningen (fx "steg i 5 timer") tæller ikke med.
 */
const AHEAD = /(natten over|dagen før|aftenen før|over natten)/i
const WAIT = /\b(læg|lad|stil)\b[^.]*?mindst\s+(\d+)\s+timer/i

const cache = new WeakMap<Recipe, string | null>()

/** Sætningen der beskriver forarbejdet, eller null hvis retten kan laves samme dag */
export function prepAhead(r: Recipe): string | null {
  if (cache.has(r)) return cache.get(r)!
  let out: string | null = null
  for (const step of r.steps) {
    for (const sentence of step.split(/(?<=\.)\s+/)) {
      const w = WAIT.exec(sentence)
      if (AHEAD.test(sentence) || (w && Number(w[2]) >= 2)) {
        // "Har I tid, så læg dem i blød …" → "Læg dem i blød …"
        const s = sentence.replace(/^har i tid,\s*så\s*/i, '').trim()
        out = s.charAt(0).toUpperCase() + s.slice(1)
        break
      }
    }
    if (out) break
  }
  cache.set(r, out)
  return out
}
