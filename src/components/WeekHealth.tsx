import { useMemo, useState } from 'react'
import type { MealPlan, Recipe } from '../types'
import { healthChecks, healthTip, weekNutrition } from '../lib/nutrition'

/** Ugens aftensmad målt mod kostrådene. Klik for at se detaljer */
export function WeekHealth({ recipes, plan, dateKeys }: { recipes: Recipe[]; plan: MealPlan; dateKeys: string[] }) {
  const [open, setOpen] = useState(false)
  const week = useMemo(() => weekNutrition(recipes, plan, dateKeys), [recipes, plan, dateKeys])
  const checks = useMemo(() => healthChecks(week), [week])
  if (!week.dinners) return null
  const ok = checks.filter((c) => c.ok).length
  const tip = healthTip(week)

  return (
    <div className="week-health">
      <button className="field-row health-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          <strong>Ugens sundhed</strong>
          <span className="subtle"> · {ok} af {checks.length} kostråd</span>
        </span>
        <span className="health-dots" aria-hidden="true">
          {checks.map((c) => (
            <span key={c.label} className={c.ok ? 'ok' : ''} />
          ))}
        </span>
      </button>
      {open && (
        <>
          <ul className="health-list">
            {checks.map((c) => (
              <li key={c.label}>
                <span className="health-label">
                  {c.ok ? '✓' : '·'} {c.label}
                </span>
                <span className="health-value">
                  {c.value} <span className="hint">{c.goal}</span>
                </span>
                <span className={`health-bar${c.ok ? '' : ' warn'}`}>
                  <span style={{ width: `${Math.min(100, c.progress * 100)}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="season-line">
            <strong>Variation:</strong> {week.cuisines.length} køkkener ({week.cuisines.join(', ')}) og {week.proteins} slags
            hovedingrediens.
          </p>
          <p className="hint">Overslag for aftensmaden ud fra ingredienserne, målt mod Fødevarestyrelsens kostråd.</p>
        </>
      )}
      {tip && <p className="season-line">💡 {tip}</p>}
    </div>
  )
}
