import type { ReactNode } from 'react'
import { formatKr } from '../lib/prices'
import type { WeekStats } from '../store'

/** Ugens fire tal. Med `from` vises også forskellen (efter tryllestaven) */
export function WeekStatsBoxes({ stats, from }: { stats: WeekStats; from?: WeekStats }) {
  const delta = (d: number, unit: string, goodWhenLower = false) => {
    if (!from) return null
    if (!d) return <small>Uændret</small>
    const good = goodWhenLower ? d < 0 : d > 0
    return <small className={good ? 'good' : 'bad'}>{`${d > 0 ? '+' : '−'}${Math.abs(d)}${unit}`}</small>
  }
  const boxes: [string, string, ReactNode][] = [
    ['Pris for ugen', formatKr(stats.cost), delta(stats.cost - (from?.cost ?? 0), ' kr', true)],
    ['Sparet på tilbud', formatKr(stats.saved), delta(stats.saved - (from?.saved ?? 0), ' kr')],
    ['Sæsonvarer', String(stats.season), delta(stats.season - (from?.season ?? 0), '')],
    ['Dage med rester', String(stats.leftovers), delta(stats.leftovers - (from?.leftovers ?? 0), '')],
  ]
  return (
    <div className="opt-stats">
      {boxes.map(([label, value, d]) => (
        <div key={label} className="opt-stat">
          <span>{label}</span>
          <strong>{value}</strong>
          {d}
        </div>
      ))}
    </div>
  )
}
