import type { Recipe } from '../types'
import { Sheet } from './Sheet'
import { timeLabel } from './TimeChip'
import { stepMinutes } from './CookMode'
import { cookMinutes, freshExtra } from '../lib/leftovers'
import { prepAhead } from '../lib/prepAhead'

/** Forklarer hvordan tiden på en opskrift er regnet ud */
export function TimeInfoSheet({ recipe, all, onClose }: { recipe: Recipe; all: Recipe[]; onClose: () => void }) {
  const total = cookMinutes(recipe, all)
  const rests = recipe.ingredients.filter((i) => i.leftover).map((i) => ({ ing: i, extra: freshExtra(i, all) }))
  const slowest = rests.reduce((m, r) => Math.max(m, r.extra), 0)
  const ahead = prepAhead(recipe)
  // Forarbejdet dagen før (fx udblødning) tæller ikke med i dagens tid
  const timed = recipe.steps
    .map((s, i) => ({ n: i + 1, text: s, min: stepMinutes(s) }))
    .filter((s) => s.min != null && s.min > 0 && !(ahead && s.text.includes(ahead.slice(0, 30))))
  const waiting = timed.reduce((sum, s) => sum + (s.min ?? 0), 0)

  return (
    <Sheet title="Sådan er tiden regnet ud" onClose={onClose}>
      <div className="time-info">
        <div className="time-total">
          <strong>{timeLabel(total)}</strong>
          <span>{rests.length ? 'fra bunden, uden rester' : 'fra start til retten står på bordet'}</span>
        </div>
        <ul className="time-rows">
          <li>
            <span>{rests.length ? 'Selve retten, når resterne er klar' : 'Selve retten'}</span>
            <strong>{timeLabel(recipe.timeMinutes)}</strong>
          </li>
          {rests
            .filter((r) => r.extra > 0)
            .map((r, k) => (
              <li key={k} className={r.extra < slowest ? 'muted' : ''}>
                <span>+ {r.ing.leftover} fra bunden</span>
                <strong>{r.extra < slowest ? 'samtidig' : `${r.extra} min`}</strong>
              </li>
            ))}
        </ul>
        {rests.some((r) => r.extra === 0) && (
          <p className="hint">{rests.filter((r) => r.extra === 0).map((r) => r.ing.leftover).join(' og ')} kan købes færdig, så det giver ingen ekstra tid.</p>
        )}
        {slowest > 0 && (
          <p className="hint">
            Har I rester fra en ret dagene før, tager den kun {timeLabel(recipe.timeMinutes)}. Det regner madplanen selv ud, når grundretten står i planen 1-4 dage før.
          </p>
        )}

        {timed.length > 0 && (
          <>
            <h3>Tid i trinene</h3>
            <ul className="time-rows">
              {timed.map((s) => (
                <li key={s.n}>
                  <span>
                    Trin {s.n}: {s.text.length > 60 ? `${s.text.slice(0, 57)}…` : s.text}
                  </span>
                  <strong>{s.min} min</strong>
                </li>
              ))}
            </ul>
            <p className="hint">
              {waiting < recipe.timeMinutes
                ? `Trinene nævner ${waiting} min. Resten af tiden går med at skrælle, hakke og gøre klar, og noget kan ske samtidig.`
                : `Trinene nævner ${waiting} min i alt, men noget af det sker samtidig.`}
            </p>
          </>
        )}

        {ahead && (
          <>
            <h3>Dagen før</h3>
            <p className="hint">{ahead} Det tæller ikke med i tiden, men står som + ved tiden.</p>
          </>
        )}
      </div>
    </Sheet>
  )
}
