import { useState } from 'react'
import { useData, updateSettings, restoreHiddenRecipes } from '../store'
import { prefsOf } from '../lib/planner'
import type { PlanPrefs } from '../types'

const healthLabels = ['Ligeglad', 'Lidt', 'Meget']

/** Indstillinger der styrer hvordan madplanen præudfyldes */
export function PlanPrefsPanel() {
  const stored = useData((d) => d.settings.planPrefs)
  const hidden = useData((d) => d.settings.hiddenRecipes?.length ?? 0)
  const prefs = prefsOf(stored)
  const [avoid, setAvoid] = useState(prefs.avoid.join(', '))
  const set = (patch: Partial<PlanPrefs>) => updateSettings({ planPrefs: { ...stored, ...patch } })

  const stepper = (label: string, key: 'fishDays' | 'veggieDays' | 'maxRedMeatDays' | 'newPerWeek', max = 7) => (
    <div className="field-row">
      <span>{label}</span>
      <div className="stepper">
        <button onClick={() => set({ [key]: Math.max(0, prefs[key] - 1) })} aria-label={`Færre: ${label}`}>
          −
        </button>
        <span>{prefs[key]}</span>
        <button onClick={() => set({ [key]: Math.min(max, prefs[key] + 1) })} aria-label={`Flere: ${label}`}>
          +
        </button>
      </div>
    </div>
  )

  return (
    <div className="panel">
      <h3>Madplanen</h3>
      <p className="subtle">
        Hver uge fyldes madplanen med forslag ud fra årstiden, jeres budget, jeres bedømmelser og en varieret, sund uge. Retter I selv vælger, bliver
        aldrig skiftet ud.
      </p>
      <label>
        Budget til aftensmad pr. uge (kr.)
        <input
          className="input"
          type="number"
          inputMode="numeric"
          min={0}
          step={50}
          value={prefs.weeklyBudget || ''}
          placeholder="Intet budget"
          onChange={(e) => set({ weeklyBudget: Math.max(0, Number(e.target.value) || 0) })}
        />
      </label>
      {stepper('Fiskedage pr. uge', 'fishDays')}
      {stepper('Vegetardage pr. uge', 'veggieDays')}
      {stepper('Højst dage med rødt kød', 'maxRedMeatDays')}
      {stepper('Nye retter pr. uge', 'newPerWeek', 4)}
      <div className="field-row">
        <span>Max tid på hverdage</span>
        <div className="stepper">
          <button onClick={() => set({ weekdayMaxMinutes: Math.max(15, prefs.weekdayMaxMinutes - 5) })} aria-label="Kortere tid">
            −
          </button>
          <span>{prefs.weekdayMaxMinutes} min</span>
          <button onClick={() => set({ weekdayMaxMinutes: Math.min(120, prefs.weekdayMaxMinutes + 5) })} aria-label="Længere tid">
            +
          </button>
        </div>
      </div>
      <div className="field-row">
        <span>Fokus på sundhed</span>
        <div className="segmented compact">
          {healthLabels.map((l, i) => (
            <button key={l} className={prefs.healthFocus === i ? 'on' : ''} onClick={() => set({ healthFocus: i as 0 | 1 | 2 })}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <label>
        Undgå <span className="hint">adskilt med komma, fx svampe, koriander, rejer</span>
        <input
          className="input"
          value={avoid}
          onChange={(e) => setAvoid(e.target.value)}
          onBlur={() => set({ avoid: avoid.split(',').map((w) => w.trim()).filter(Boolean) })}
        />
      </label>
      {hidden > 0 && (
        <button className="text-btn" onClick={restoreHiddenRecipes}>
          Hent {hidden} slettede standardopskrifter tilbage
        </button>
      )}
    </div>
  )
}
