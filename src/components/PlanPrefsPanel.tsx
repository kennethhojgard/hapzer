import { useData, updateSettings, restoreHiddenRecipes } from '../store'
import { ThemeIcon } from './ThemeIcon'
import { prefsOf } from '../lib/planner'
import type { PlanPrefs, Recipe } from '../types'
import { RecipeImage } from './RecipeImage'
import { Icon } from './Icon'
import { organicLabels } from '../lib/organic'
import { THEMES, themeOf, type ThemeId } from '../lib/themes'
import { Sheet } from './Sheet'
import { useState, type ReactNode } from 'react'

// Små billeder til dage hvor I ikke laver mad (samme som i "Hvad skal I spise")
const NOTE_SLUGS: Record<string, string> = { Rester: 'rester', 'Ude at spise': 'ude-at-spise', Takeaway: 'takeaway', 'Hos familie': 'hos-familie' }

const DAYS: [number, string][] = [
  [1, 'Mandag'],
  [2, 'Tirsdag'],
  [3, 'Onsdag'],
  [4, 'Torsdag'],
  [5, 'Fredag'],
  [6, 'Lørdag'],
  [0, 'Søndag'],
]

/** Proteinerne i ugen: felt, navn og ikon (fra typerne) */
const PROTEINS: ['fishDays' | 'veggieDays' | 'maxRedMeatDays', string, string][] = [
  ['fishDays', 'Fisk', 'fisk'],
  ['veggieDays', 'Vegetar', 'vegetar'],
  ['maxRedMeatDays', 'Kød', 'okse'],
]

const healthLabels = ['Ligeglad', 'Lidt', 'Meget']

/**
 * Felterne, der styrer madplanen. Bruges både af de faste indstillinger i Profil og af "Tilpas ugen",
 * der kun gælder én uge (week: med budget, uden de faste temadage-ord)
 */
export function PrefsFields({
  prefs,
  set,
  week,
  dayEvents,
  dayDishes,
  dayDates,
  blocked,
}: {
  prefs: PlanPrefs
  set: (patch: Partial<PlanPrefs>) => void
  week?: boolean
  /** Aftaler omkring aftensmaden fra Google Kalender, fx "17.00–19.00 Fodbold" */
  dayEvents?: Partial<Record<number, string[]>>
  /** Retter, der allerede står på dagen i ugen (vises under dagen, Kenneth 27/12) */
  dayDishes?: Partial<Record<number, Recipe>>
  /** Datoen for hver ugedag, når det er én bestemt uge (fx "28. dec.") */
  dayDates?: Partial<Record<number, string>>
  blocked?: Partial<Record<number, string>>
}) {
  const [pickDay, setPickDay] = useState<number | null>(null)
  const themeDays = prefs.themeDays ?? {}
  const setTheme = (dow: number, id: ThemeId | undefined) => {
    const next = { ...themeDays }
    if (id) next[dow] = id
    else delete next[dow]
    set({ themeDays: next })
    setPickDay(null)
  }
  // Fisk, vegetar og rødt kød kan tilsammen højst fylde ugens 7 dage (Kenneth 27/12)
  const room = 7 - prefs.fishDays - prefs.veggieDays - prefs.maxRedMeatDays
  const proteinMax = (key: 'fishDays' | 'veggieDays' | 'maxRedMeatDays') => prefs[key] + Math.max(0, room)
  const stepper = (label: string, key: 'fishDays' | 'veggieDays' | 'maxRedMeatDays' | 'newPerWeek', max = key === 'newPerWeek' ? 4 : proteinMax(key)) => (
    <div className="field-row">
      <span>{label}</span>
      <div className="stepper">
        <button onClick={() => set({ [key]: Math.max(0, prefs[key] - 1) })} aria-label={`Færre: ${label}`}>
          −
        </button>
        <span>{prefs[key]}</span>
        <button onClick={() => set({ [key]: Math.min(max, prefs[key] + 1) })} disabled={prefs[key] >= max} aria-label={`Flere: ${label}`}>
          +
        </button>
      </div>
    </div>
  )
  const section = (title: string, children: ReactNode, hint?: string) => (
    <section className="prefs-section">
      <h4 className="prefs-section-title">{title}</h4>
      {hint && <p className="hint prefs-section-hint">{hint}</p>}
      <div className="prefs-card">{children}</div>
    </section>
  )
  const proteins = section(
        'Sådan bygges madplanen op',
        <div className="protein-grid">
          {PROTEINS.map(([key, label, icon]) => {
            const max = proteinMax(key)
            return (
              <div key={key} className="protein-cell">
                <span className="protein-name">
                  <ThemeIcon id={icon} className="theme-icon small" />
                  {label}
                </span>
                <div className="stepper">
                  <button onClick={() => set({ [key]: Math.max(0, prefs[key] - 1) })} aria-label={`Færre: ${label}`}>
                    −
                  </button>
                  <span>{prefs[key]}</span>
                  <button onClick={() => set({ [key]: Math.min(max, prefs[key] + 1) })} disabled={prefs[key] >= max} aria-label={`Flere: ${label}`}>
                    +
                  </button>
                </div>
              </div>
            )
          })}
        </div>,
        'Antal dage. For rødt kød er tallet et loft.',
      )
  return (
    <>
      {!week && proteins}
      {!week &&
        section(
          'Tid',
        <div className="field-row">
          <span>Hverdage</span>
          <div className="stepper">
            <button
              onClick={() =>
                set({
                  weekdayMaxMinutes: Math.max(15, prefs.weekdayMaxMinutes - 5),
                })
              }
              aria-label="Kortere tid"
            >
              −
            </button>
            <span>{prefs.weekdayMaxMinutes} min</span>
            <button
              onClick={() =>
                set({
                  weekdayMaxMinutes: Math.min(120, prefs.weekdayMaxMinutes + 5),
                })
              }
              aria-label="Længere tid"
            >
              +
            </button>
          </div>
        </div>,
      )}
      {!week && section('Variation', stepper('Nye retter', 'newPerWeek'))}
      {section(
        week ? 'Madplan' : 'Fast type pr. dag',
        DAYS.map(([dow, label]) => {
          const t = themeOf(themeDays[dow])
          // I ugen: lille billede af retten, dagen over retten og typen som en lille mærkat (Kenneth 27/12)
          if (week) {
            const dish = dayDishes?.[dow]
            const note = blocked?.[dow]
            const events = dayEvents?.[dow] ?? []
            const type = (
              <span className={`wp-day-type${t ? ' on' : ''}`}>
                {t ? (
                  <>
                    <ThemeIcon id={t.id} className="theme-icon small" />
                    <span>{t.label}</span>
                  </>
                ) : (
                  'Vælg type'
                )}
              </span>
            )
            const body = (
              <>
                {dish && !note ? (
                  <RecipeImage recipe={dish} size="xs" />
                ) : note && NOTE_SLUGS[note] ? (
                  <span className="wp-day-thumb note" aria-hidden="true">
                    <img src={`${import.meta.env.BASE_URL}notes/${NOTE_SLUGS[note]}.webp`} alt="" />
                  </span>
                ) : (
                  <span className="wp-day-thumb" aria-hidden="true">
                    {label.slice(0, 3)}
                  </span>
                )}
                <span className="wp-day-text">
                  <small>
                    {label}
                    {dayDates?.[dow] && <span className="wp-day-date"> {dayDates[dow]}</span>}
                  </small>
                  <strong>{note ?? dish?.title ?? 'Ingen ret endnu'}</strong>
                  {/* Aftalerne omkring aftensmaden, så man kan vælge en ret, der passer (Kenneth 28/12) */}
                  {events.slice(0, 2).map((e, i) => (
                    <span key={i} className="wp-day-event">
                      <Icon name="kalender" size={14} />
                      <span>{e}</span>
                      {i === 1 && events.length > 2 && <span className="more">+{events.length - 2}</span>}
                    </span>
                  ))}
                  {/* Typen står under retten, så titlen har hele bredden (Kenneth 27/12) */}
                  {!note && (
                    <span className="wp-day-meta">
                      {type}
                    </span>
                  )}
                </span>
              </>
            )
            if (note)
              return (
                <div key={dow} className="wp-day blocked" aria-disabled="true">
                  {body}
                </div>
              )
            return (
              <button key={dow} className="wp-day" onClick={() => setPickDay(dow)} aria-label={[`${label}: vælg type`, ...events].join('. ')}>
                {body}
                <Icon name="chevronRight" size={16} />
              </button>
            )
          }
          // En dag, hvor I spiser ude (eller har en note), kan ikke få en type
          if (blocked?.[dow])
            return (
              <div key={dow} className="theme-day blocked" aria-disabled="true">
                <span className="theme-day-name">{label}</span>
                <span className="theme-day-value">{blocked[dow]}</span>
              </div>
            )
          return (
            <button key={dow} className={`theme-day${t ? ' on' : ''}`} onClick={() => setPickDay(dow)}>
              <span className="theme-day-name">
                {label}
              </span>
              <span className="theme-day-value">
                {t ? (
                  <>
                    <ThemeIcon id={t.id} className="theme-icon small" />
                    {t.label}
                  </>
                ) : (
                  'Ingen type'
                )}
                <Icon name="chevronRight" size={16} />
              </span>
            </button>
          )
        }),
        week ? undefined : 'Fx suppe om mandagen eller hyggemad om fredagen.',
      )}
      {pickDay != null && (
        <Sheet title={`Type om ${DAYS.find(([d]) => d === pickDay)![1].toLowerCase()}en`} onClose={() => setPickDay(null)}>
          <div className="theme-options">
            <button className={`theme-option${!themeDays[pickDay] ? ' on' : ''}`} onClick={() => setTheme(pickDay, undefined)}>
              <span className="theme-option-emoji">–</span>
              <span>
                <strong>Ingen type</strong>
                <small>Madplanen vælger frit</small>
              </span>
            </button>
            {/* Kun typer: proteinerne styres af Proteiner-afsnittet (Kenneth 27/12) */}
            {THEMES.filter((t) => t.group === 'type').map((t) => (
              <button key={t.id} className={`theme-option${themeDays[pickDay] === t.id ? ' on' : ''}`} onClick={() => setTheme(pickDay, t.id)}>
                <span className="theme-option-emoji">
                  <ThemeIcon id={t.id} />
                </span>
                <span>
                  <strong>{t.label}</strong>
                  <small>{t.hint}</small>
                </span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {/* I Tilpas ugen kommer dagene først, så budget og proteiner (Kenneth 27/12) */}
      {week &&
        section(
          'Budget',
          <div className="field-row">
            <span>Hele ugen</span>
            <div className="stepper">
              <button onClick={() => set({ weeklyBudget: Math.max(100, prefs.weeklyBudget - 25) })} aria-label="Lavere budget">
                −
              </button>
              <span>{prefs.weeklyBudget.toLocaleString('da-DK')} kr.</span>
              <button onClick={() => set({ weeklyBudget: prefs.weeklyBudget + 25 })} aria-label="Højere budget">
                +
              </button>
            </div>
          </div>,
        )}
      {week && proteins}
      {section(
        'Sundhed',
        <div className="segmented">
          {healthLabels.map((l, i) => (
            <button key={l} className={Math.min(2, prefs.healthFocus) === i ? 'on' : ''} onClick={() => set({ healthFocus: i })}>
              {l}
            </button>
          ))}
        </div>,
      )}
    </>
  )
}

/** Indstillinger der styrer hvordan madplanen præudfyldes */
export function PlanPrefsPanel() {
  const stored = useData((d) => d.settings.planPrefs)
  const hidden = useData((d) => d.settings.hiddenRecipes?.length ?? 0)
  const prefs = prefsOf(stored)
  const set = (patch: Partial<PlanPrefs>) => updateSettings({ planPrefs: { ...stored, ...patch } })

  return (
    <div className="panel">
      <h3>Madplanen</h3>
      <p className="subtle">Forslag ud fra årstid, budget og jeres bedømmelser. Retter, I selv vælger, bliver ikke skiftet ud.</p>
      <PrefsFields prefs={prefs} set={set} />
      <section className="prefs-section">
        <h4 className="prefs-section-title">Økologi</h4>
        <div className="prefs-card">
          <div className="segmented">
            {organicLabels.map((l, i) => (
              <button key={l} className={(prefs.organic ?? 0) === i ? 'on' : ''} onClick={() => set({ organic: i as 0 | 1 | 2 })}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <p className="hint prefs-section-hint prefs-after">
          {prefs.organic === 2
            ? 'Frugt, grønt, mejeri, kød og kolonial købes økologisk, hvor det findes. Priserne i appen regnes med økologisk merpris.'
            : prefs.organic === 1
              ? 'Mælk, æg, kød, kartofler, gulerødder, frugt og salat købes økologisk. Priserne i appen regnes med økologisk merpris.'
              : 'Varerne regnes med almindelige priser.'}
        </p>
      </section>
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
