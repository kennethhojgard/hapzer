import type { Recipe } from '../types'
import { monthSpan, seasonYear } from '../lib/season'

const letters = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

const joinList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} og ${xs[xs.length - 1]}` : xs[0] ?? '')

/** Viser hvornår på året retten er bedst, ud fra danske sæsonvarer */
export function SeasonCard({ recipe }: { recipe: Recipe }) {
  const { share, best, items } = seasonYear(recipe)
  const now = new Date().getMonth() + 1
  const hasSeason = best.length > 0
  const bestItems = items.filter((i) => best.every((m) => i.months.includes(m))).map((i) => i.label)
  const notNow = items.filter((i) => !i.months.includes(now)).map((i) => i.label)

  return (
    <section className="season-card">
      <h3>I sæson</h3>
      {hasSeason ? (
        <>
          <p className="season-best">
            Bedst i <strong>{monthSpan(best)}</strong>
            {bestItems.length > 0 && <>, når {joinList(bestItems.slice(0, 3))} er i dansk sæson</>}.
          </p>
          <div className="season-months" role="img" aria-label={`Bedst i ${monthSpan(best)}`}>
            {share.map((s, i) => (
              <div key={i} className={`season-month${i + 1 === now ? ' now' : ''}`}>
                <span className="season-bar" style={{ ['--s' as string]: s }} data-best={best.includes(i + 1) || undefined} />
                <span className="season-letter">{letters[i]}</span>
              </div>
            ))}
          </div>
          <p className="season-now">
            {best.includes(now)
              ? 'Lige nu er et godt tidspunkt at lave den.'
              : notNow.length > 0
                ? `Lige nu er ${joinList(notNow)} ikke i dansk sæson.`
                : 'Kan godt laves nu, men er bedst senere.'}
          </p>
        </>
      ) : (
        <p className="season-best">Kan laves hele året. Ingen af ingredienserne følger sæsonen.</p>
      )}
    </section>
  )
}
