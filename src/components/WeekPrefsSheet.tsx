import { useState } from 'react'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { showAlert } from './Dialog'
import { PrefsFields } from './PlanPrefsPanel'
import { prefsOf } from '../lib/planner'
import { busyAmong, optimizeWeek, replanWeek, useData, useRecipes, weekPrefsOf } from '../store'
import { fromKey, shortDate } from '../lib/dates'
import type { MealPlan, PlanPrefs, Recipe } from '../types'

/**
 * "Tilpas ugen" (Kenneth 27/12): de samme valg som madplanens indstillinger i Profil, men kun for én uge.
 * Intet ændres, før man trykker "Lav ugen om"
 */
export function WeekPrefsSheet({ keys, week, onClose, onDone }: { keys: string[]; week: number; onClose: () => void; onDone: (before: MealPlan, text: string) => void }) {
  const monday = keys[0]
  const base = prefsOf(useData((d) => d.settings.planPrefs))
  const hadOwn = !!Object.keys(useData((d) => d.settings.weekPrefs?.[monday]) ?? {}).length
  // Travle aftener i Google Kalender bliver til Hurtig mad, hvis dagen ikke allerede har et tema
  const plan = useData((d) => d.plan)
  // Dage, hvor I spiser ude eller har en note, laves ikke om og kan ikke få et tema
  const blocked: Partial<Record<number, string>> = {}
  for (const k of keys) if (plan[k]?.away || plan[k]?.note) blocked[fromKey(k).getDay()] = plan[k].note || 'Ude at spise'
  const recipes = useRecipes()
  const dishes: Partial<Record<number, Recipe>> = {}
  for (const k of keys) {
    const id = plan[k]?.recipeId
    const r = id ? recipes.find((x) => x.id === id) : undefined
    if (r && !blocked[fromKey(k).getDay()]) dishes[fromKey(k).getDay()] = r
  }
  const busy = busyAmong(keys).map((k) => fromKey(k).getDay()).filter((d) => !blocked[d])
  const withBusy = (p: PlanPrefs): PlanPrefs => {
    const themeDays = { ...p.themeDays }
    for (const dow of busy) if (!themeDays[dow]) themeDays[dow] = 'hurtig'
    return { ...p, themeDays }
  }
  const [start, setStart] = useState(() => withBusy(weekPrefsOf(monday)))
  const [manual, setManual] = useState<Partial<PlanPrefs>>({})
  const [fresh, setFresh] = useState(false)
  const prefs: PlanPrefs = { ...start, ...manual }
  const apply = () => onDone(replanWeek(keys, prefs, fresh), fresh ? 'Her er en helt ny uge' : 'Ugen er lavet om')
  // Tryllestaven (Kenneth 27/12): mest for pengene, flere sæsonvarer og rester. Kan fortrydes
  const magic = () => {
    const res = optimizeWeek(keys)
    if (res) onDone(res.before, res.text)
    else void showAlert('Ugen er allerede godt skruet sammen. Retter, I selv har valgt, bliver altid stående.')
  }
  const isBase = JSON.stringify(prefs) === JSON.stringify(withBusy(base))
  return (
    <Sheet title={`Tilpas uge ${week}`} onClose={onClose}>
      <p className="hint week-prefs-intro">Gælder kun uge {week}. Dage ude og fødselsdage røres ikke.</p>
      <button className="week-magic" onClick={magic}>
        <span className="week-magic-icon" aria-hidden="true">
          <Icon name="wand" />
        </span>
        <span className="week-magic-text">
          <strong>Optimér ugen</strong>
          <small>Mest for pengene, flere sæsonvarer og brug af rester. Retter, I selv har valgt, bliver stående.</small>
        </span>
        <Icon name="chevronRight" size={16} />
      </button>
      <PrefsFields prefs={prefs} set={(p) => setManual((m) => ({ ...m, ...p }))} week dayDishes={dishes} dayDates={Object.fromEntries(keys.map((k) => [fromKey(k).getDay(), shortDate(fromKey(k))]))} dayNotes={Object.fromEntries(busy.map((d) => [d, 'Travl aften i kalenderen']))} blocked={blocked} />
      <section className="prefs-section">
        <div className="prefs-card">
          <label className="field-row week-fresh">
            <span>
              Skift alle retter ud
              <small>Ingen af ugens retter nu kommer igen</small>
            </span>
            <input type="checkbox" checked={fresh} onChange={(e) => setFresh(e.target.checked)} />
          </label>
        </div>
      </section>
      <button className="btn primary week-apply" onClick={apply}>
        <Icon name="refresh" size={18} /> Lav ugen om
      </button>
      {(hadOwn || !isBase) && (
        <button
          className="text-btn week-reset"
          onClick={() => {
            setStart(withBusy(base))
            setManual({})
          }}
        >
          Start fra jeres faste indstillinger
        </button>
      )}
    </Sheet>
  )
}
