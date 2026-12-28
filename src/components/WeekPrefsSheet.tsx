import { useState } from 'react'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { WeekStatsBoxes } from './WeekStatsBoxes'
import { showAlert } from './Dialog'
import { PrefsFields } from './PlanPrefsPanel'
import { prefsOf } from '../lib/planner'
import { type WeekStats, busyAmong, optimizeWeek, weekStats, replanWeek, useData, useRecipes, weekPrefsOf } from '../store'
import { eveningEvents, eventTime, useGoogle } from '../google/calendar'
import { fromKey, shortDate } from '../lib/dates'
import type { MealPlan, PlanPrefs, Recipe } from '../types'

/**
 * "Tilpas ugen" (Kenneth 27/12): de samme valg som madplanens indstillinger i Profil, men kun for én uge.
 * Intet ændres, før man trykker "Lav ugen om"
 */
type Props = { keys: string[]; week: number; onClose: () => void; onDone: (before: MealPlan, text: string, stats?: OptimizeStats) => void }
export type OptimizeStats = { from: WeekStats; to: WeekStats; created: boolean }

/**
 * Arket bliver stående, når man swiper til en anden uge (Kenneth 27/12). Kun indholdet skiftes,
 * og det glider ind fra den side, man swiper mod. Indholdet starter forfra for hver uge
 */
export function WeekPrefsSheet(props: Props) {
  const monday = props.keys[0]
  const [seen, setSeen] = useState({ monday, dir: '' })
  if (seen.monday !== monday) setSeen({ monday, dir: monday > seen.monday ? 'next' : 'prev' })
  const dir = seen.monday === monday ? seen.dir : ''
  return (
    <Sheet title={`Tilpas uge ${props.week}`} onClose={props.onClose}>
      <div key={monday} className={`week-prefs-page ${dir}`}>
        <WeekPrefsBody {...props} />
      </div>
    </Sheet>
  )
}

function WeekPrefsBody({ keys, week, onDone }: Props) {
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
  const google = useGoogle()
  const dayEvents: Partial<Record<number, string[]>> = {}
  if (google.settings.connected)
    for (const k of keys) dayEvents[fromKey(k).getDay()] = eveningEvents(google.busy[k], k).map((e) => `${eventTime(e)} ${e.title}`)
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
  // En uge uden retter: knappen laver madplanen i stedet (Kenneth 27/12)
  const empty = !keys.some((k) => plan[k]?.recipeId)
  const magic = () => {
    const res = optimizeWeek(keys, prefs)
    if (res) onDone(res.before, res.text, res.stats)
    else void showAlert('Ugen er allerede godt skruet sammen. Retter, I selv har valgt, bliver altid stående.')
  }
  const isBase = JSON.stringify(prefs) === JSON.stringify(withBusy(base))
  return (
    <>
      <p className="hint week-prefs-intro">Gælder kun uge {week}. Dage ude og fødselsdage røres ikke.</p>
      {/* Ugens tal står der altid, så man kan se, hvad en optimering flytter (Kenneth 27/12) */}
      {!empty && <WeekStatsBoxes stats={weekStats(keys)} />}
      <button className="week-magic" onClick={magic}>
        <span className="week-magic-icon" aria-hidden="true">
          <Icon name="wand" />
        </span>
        <span className="week-magic-text">
          <strong>{empty ? 'Opret madplan for ugen' : 'Optimér ugen'}</strong>
          <small>
            {empty
              ? 'Efter jeres valg herunder, med mest for pengene, sæsonvarer og brug af rester.'
              : 'Mest for pengene, flere sæsonvarer og brug af rester. Retter, I selv har valgt, bliver stående.'}
          </small>
        </span>
        <Icon name="chevronRight" size={16} />
      </button>
      <PrefsFields prefs={prefs} set={(p) => setManual((m) => ({ ...m, ...p }))} week dayDishes={dishes} dayDates={Object.fromEntries(keys.map((k) => [fromKey(k).getDay(), shortDate(fromKey(k))]))} dayEvents={dayEvents} blocked={blocked} />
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
    </>
  )
}
