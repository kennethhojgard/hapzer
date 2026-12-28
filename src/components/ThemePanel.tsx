import { setThemeChoice, useThemeChoice, type ThemeChoice } from '../lib/theme'

const choices: [ThemeChoice, string][] = [
  ['auto', 'Automatisk'],
  ['lys', 'Lys'],
  ['moerk', 'Mørk'],
]

/** Lys eller mørk udgave (Kenneth 28/12). Gælder kun den telefon, man står med */
export function ThemePanel() {
  const choice = useThemeChoice()
  return (
    <div className="panel" id="udseende">
      <h3>Udseende</h3>
      <div className="segmented" role="group" aria-label="Udseende">
        {choices.map(([v, label]) => (
          <button key={v} className={choice === v ? 'on' : ''} aria-pressed={choice === v} onClick={() => setThemeChoice(v)}>
            {label}
          </button>
        ))}
      </div>
      <p className="subtle">
        {choice === 'auto' ? 'Følger telefonens egen indstilling for lys og mørk.' : 'Gælder kun på denne telefon.'}
      </p>
    </div>
  )
}
