import { useData, updateSettings, restoreHiddenRecipes } from '../store'
import { prefsOf } from '../lib/planner'
import type { PlanPrefs } from '../types'
import { Icon } from './Icon'
import { organicLabels } from '../lib/organic'

const healthLabels = ['Ligeglad', 'Lidt', 'Meget']

/** Indstillinger der styrer hvordan madplanen præudfyldes */
export function PlanPrefsPanel() {
  const stored = useData((d) => d.settings.planPrefs)
  const hidden = useData((d) => d.settings.hiddenRecipes?.length ?? 0)
  const prefs = prefsOf(stored)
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
        Hver uge fyldes madplanen med forslag ud fra årstiden, jeres budget (under Budget), jeres bedømmelser og en varieret, sund uge. Retter I selv vælger, bliver
        aldrig skiftet ud.
      </p>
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
      <div className="field-stack">
        <span>Fokus på sundhed</span>
        <div className="segmented">
          {healthLabels.map((l, i) => (
            <button key={l} className={prefs.healthFocus === i ? 'on' : ''} onClick={() => set({ healthFocus: i as 0 | 1 | 2 })}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="field-stack">
        <span>Økologi</span>
        <div className="segmented">
          {organicLabels.map((l, i) => (
            <button key={l} className={(prefs.organic ?? 0) === i ? 'on' : ''} onClick={() => set({ organic: i as 0 | 1 | 2 })}>
              {l}
            </button>
          ))}
        </div>
        <p className="hint">
          {prefs.organic === 2
            ? 'Frugt, grønt, mejeri, kød og kolonial købes økologisk, hvor det findes. Priserne i appen regnes med økologisk merpris.'
            : prefs.organic === 1
              ? 'Mælk, æg, kød, kartofler, gulerødder, frugt og salat købes økologisk. Priserne i appen regnes med økologisk merpris.'
              : 'Varerne regnes med almindelige priser.'}
        </p>
      </div>
      {prefs.avoid.length > 0 && (
        <div className="field-stack">
          <span>Fravalg for hele husstanden</span>
          <div className="chip-row">
            {prefs.avoid.map((w) => (
              <button key={w} className="chip small active-filter" onClick={() => set({ avoid: prefs.avoid.filter((x) => x !== w) })} aria-label={`Fjern ${w}`}>
                {w} <Icon name="close" size={12} />
              </button>
            ))}
          </div>
          <p className="hint">Fravalg sættes nu pr. person under Personer i husstanden. Fjern dem her, når de er flyttet.</p>
        </div>
      )}
      {hidden > 0 && (
        <button className="text-btn" onClick={restoreHiddenRecipes}>
          Hent {hidden} slettede standardopskrifter tilbage
        </button>
      )}
    </div>
  )
}
