import type { Recipe } from '../types'
import { Sheet } from './Sheet'
import { dailyReference } from '../data/foods'
import { recipeNutrients } from '../lib/foodNutrition'
import { dishNutrition, goals } from '../lib/nutrition'
import { healthOf } from '../lib/planner'
import './household.css'

const fmt = (n: number, digits = 1) => n.toLocaleString('da-DK', { maximumFractionDigits: n >= 10 ? 0 : digits })
const round10 = (n: number) => Math.round(n / 10) * 10

const rows: { key: keyof typeof dailyReference | 'fat' | 'carbs'; label: string; unit: string }[] = [
  { key: 'kcal', label: 'Energi', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'fat', label: 'Fedt', unit: 'g' },
  { key: 'carbs', label: 'Kulhydrat', unit: 'g' },
  { key: 'fiber', label: 'Kostfibre', unit: 'g' },
  { key: 'vitC', label: 'C-vitamin', unit: 'mg' },
  { key: 'vitD', label: 'D-vitamin', unit: 'µg' },
  { key: 'b12', label: 'B12-vitamin', unit: 'µg' },
  { key: 'folate', label: 'Folat', unit: 'µg' },
  { key: 'iron', label: 'Jern', unit: 'mg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
]

export const healthLabels = { 1: 'Hyggemad', 2: 'Almindelig', 3: 'Let og sund' } as const
const healthText = {
  1: 'En ret til hyggedage. Fint en gang imellem, men ikke for ofte.',
  2: 'En almindelig hverdagsret.',
  3: 'Meget grønt og ikke for fed. Sådan en ret må gerne komme tit.',
} as const

/** Rimelig andel af dagens energi til aftensmaden (ca. en tredjedel af 2400 kcal) */
const DINNER_KCAL = 800
/** Højst ca. 500 g rødt kød (råvægt) om ugen, dvs. ca. 70 g om dagen */
const RED_PER_DAY = 70

interface Check {
  ok: boolean | null
  text: string
}

/** Hvor sund er én voksenportion: kostrådene og næringsindholdet */
export function PortionInfoSheet({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const health = healthOf(recipe)
  const n = recipeNutrients(recipe)
  const d = dishNutrition(recipe)
  const p = n.perPortion
  const reliable = n.coverage >= 0.6 && p.kcal >= 150 && p.kcal <= 2000

  const checks: Check[] = [
    {
      ok: d.veg >= goals.vegPerDinner,
      text: `${round10(d.veg)} g frugt og grønt. Kostrådene siger ca. ${goals.vegPerDinner} g til aftensmaden.`,
    },
    d.fish > 0 && { ok: true, text: `${round10(d.fish)} g fisk. Kostrådene siger 350 g fisk om ugen.` },
    d.redMeat > 0 && {
      ok: d.redMeat <= RED_PER_DAY * 1.5,
      text: `${round10(d.redMeat)} g rødt kød. Højst ca. ${RED_PER_DAY} g om dagen i snit.`,
    },
    d.legumes && { ok: true, text: 'Bælgfrugter, fx bønner eller linser.' },
    d.wholegrain && { ok: true, text: 'Fuldkorn.' },
    reliable && {
      ok: p.kcal <= DINNER_KCAL * 1.15 ? true : null,
      text: `Ca. ${round10(p.kcal)} kcal, ${Math.round((p.kcal / dailyReference.kcal) * 100)} % af en voksens dag. Aftensmaden er typisk ca. en tredjedel.`,
    },
    reliable && {
      ok: p.fiber >= 8,
      text: `${fmt(p.fiber, 0)} g kostfibre. Målet er 30 g om dagen, ca. 10 g til aftensmaden.`,
    },
  ].filter(Boolean) as Check[]

  return (
    <Sheet title="Én portion" onClose={onClose}>
      <div className={`health-badge h${health}`}>
        <strong>{healthLabels[health]}</strong>
        <span>{healthText[health]}</span>
      </div>

      <h3>Kostrådene</h3>
      <ul className="health-checks">
        {checks.map((c, i) => (
          <li key={i} className={c.ok === false ? 'warn' : c.ok ? 'ok' : ''}>
            <span aria-hidden="true">{c.ok === false ? '!' : c.ok ? '✓' : 'i'}</span>
            <span>{c.text}</span>
          </li>
        ))}
      </ul>

      <h3>Næring pr. voksenportion</h3>
      {reliable ? (
        <>
          <table className="nutri-table">
            <tbody>
              <tr>
                <td>
                  <strong>Pr. portion</strong>
                </td>
                <td />
                <td className="hint">af dagsbehov</td>
              </tr>
              {rows.map((r) => {
                const v = p[r.key]
                const ref = r.key in dailyReference ? dailyReference[r.key as keyof typeof dailyReference] : undefined
                return (
                  <tr key={r.key}>
                    <td>{r.label}</td>
                    <td>{`${fmt(r.key === 'kcal' ? round10(v) : v)} ${r.unit}`}</td>
                    <td>{ref ? `${Math.round((v / ref) * 100)} %` : ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="hint">
            Skøn ud fra {Math.round(n.coverage * 100)} % af ingredienserne. Tal fra © Den Danske Fødevaredatabase, version 6.1 (maj
            2026), DTU Fødevareinstituttet. Dagsbehov er for en voksen efter de nordiske anbefalinger.
          </p>
        </>
      ) : (
        <p className="subtle">Vi har ikke næringsdata nok for retten til at regne det ud.</p>
      )}
    </Sheet>
  )
}
