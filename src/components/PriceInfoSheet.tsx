import type { Recipe } from '../types'
import { Sheet } from './Sheet'
import { costLines, formatKr, recipeCost } from '../lib/prices'
import { formatAmount } from '../lib/ingredients'

const kr = (n: number) => `${n < 10 ? n.toFixed(1).replace(/\.0$/, '').replace('.', ',') : Math.round(n)} kr.`

/** Forklarer hvordan prisen på en opskrift er regnet ud */
export function PriceInfoSheet({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const cost = recipeCost(recipe)
  const lines = costLines(recipe)
  const bought = lines.filter((l) => !l.atHome).sort((a, b) => b.price - a.price)
  const home = lines.filter((l) => l.atHome)
  const servings = recipe.servings || 1
  const guessed = bought.filter((l) => !l.known)

  return (
    <Sheet title="Sådan er prisen regnet ud" onClose={onClose}>
      <div className="time-info">
        <div className="time-total">
          <strong>{formatKr(cost.perServing)}</strong>
          <span>
            pr. person: {formatKr(cost.total)} for hele retten delt på {servings} portioner
          </span>
        </div>
        <ul className="time-rows">
          {bought.map((l, k) => (
            <li key={k}>
              <span>
                {[formatAmount(l.ing.amount, l.ing.unit), l.ing.leftover ? `${l.ing.leftover} (rester)` : l.ing.name].filter(Boolean).join(' ')}
                {(l.onOffer || l.organic || !l.known) && (
                  <span className="price-tags">
                    {l.onOffer && <span className="price-tag offer">Tilbud{l.onOffer.store ? ` i ${l.onOffer.store}` : ''}</span>}
                    {l.organic && <span className="price-tag organic">Øko</span>}
                    {!l.known && <span className="price-tag guess">Skøn</span>}
                  </span>
                )}
              </span>
              <strong>{kr(l.price)}</strong>
            </li>
          ))}
          <li className="sum">
            <span>Hele retten</span>
            <strong>{formatKr(cost.total)}</strong>
          </li>
        </ul>

        {cost.saved > 0.5 && <p className="hint">Tilbud sparer ca. {formatKr(cost.saved)} på hele retten.</p>}
        {bought.some((l) => l.ing.leftover) && (
          <p className="hint">Rester tæller med til fuld pris, som hvis I laver dem fra bunden. I madplanen bliver de trukket fra, når grundretten er lavet dagene før.</p>
        )}
        {guessed.length > 0 && <p className="hint">"Skøn" betyder, at vi ikke kender varens pris, så den er sat til et fast beløb.</p>}
        {bought.some((l) => l.organic) && <p className="hint">Øko-varer er regnet med økologisk merpris, fordi I har valgt det under Profil → Madplanen.</p>}
        {home.length > 0 && (
          <>
            <h3>Tæller ikke med</h3>
            <p className="hint">
              {home.map((l) => l.ing.name).join(', ')}. Det er basisvarer, I altid har hjemme. I kan rette listen under Indkøb → Basisvarer.
            </p>
          </>
        )}
        <p className="hint">Priserne er typiske supermarkedspriser. Når I scanner kvitteringer, bruges jeres egne priser i stedet.</p>
      </div>
    </Sheet>
  )
}
