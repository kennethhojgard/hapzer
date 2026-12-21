import { useMemo, useState } from 'react'
import { addShoppingItem, useData, useRecipes } from '../store'
import { loadOffers, useOffers, chainName } from '../offers/offers'
import type { RawOffer } from '../offers/tjek'
import type { MatchedOffer } from '../offers/match'
import { recipeCost, formatKr } from '../lib/prices'
import { guessAisle } from '../lib/ingredients'
import { fromKey, shortDate } from '../lib/dates'
import { Icon } from './Icon'
import { RecipeCard } from './RecipeCard'

const kr = (n: number) => n.toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const perLabel = { kg: 'kg', l: 'l', stk: 'stk', pak: '' } as const
const PAGE = 60

const unitPriceText = (o: RawOffer) =>
  o.unitPrice && o.unitPrice.per !== 'pak' ? `${kr(o.unitPrice.value)} kr./${perLabel[o.unitPrice.per]}` : ''

/** Ugens tilbud fra de valgte kæder, og de retter der bliver billigere af dem */
export function OffersView({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const s = useOffers()
  const selected = useData((d) => d.settings.offerChains)
  const recipes = useRecipes()
  const [q, setQ] = useState('')
  const [chain, setChain] = useState<string | null>(null)
  const [onlyFood, setOnlyFood] = useState(true)
  const [shown, setShown] = useState(PAGE)
  const [added, setAdded] = useState<Set<string>>(new Set())

  // Retter der er billigst i forhold til normalt lige nu (s.matched ændres, når nye tilbud er hentet)
  const deals = useMemo(
    () =>
      recipes
        .map((r) => ({ r, c: recipeCost(r) }))
        .filter((x) => x.c.saved >= 5)
        .sort((a, b) => b.c.saved / b.c.total - a.c.saved / a.c.total)
        .slice(0, 5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recipes, s.matched],
  )

  const query = q.trim().toLowerCase()
  const list: (RawOffer | MatchedOffer)[] = useMemo(() => {
    const base: (RawOffer | MatchedOffer)[] = onlyFood ? [...s.matched].sort((a, b) => (a.ratio ?? 1) - (b.ratio ?? 1)) : [...s.all].sort((a, b) => a.title.localeCompare(b.title, 'da'))
    return base.filter((o) => {
      if (chain && o.chain !== chain) return false
      const hay = `${o.title} ${o.description ?? ''} ${'key' in o ? o.key : ''}`.toLowerCase()
      return query.split(/\s+/).every((w) => hay.includes(w))
    })
  }, [s.all, s.matched, onlyFood, chain, query])

  const add = (o: RawOffer | MatchedOffer) => {
    const name = 'key' in o ? o.key.charAt(0).toUpperCase() + o.key.slice(1) : o.title
    addShoppingItem({ name, aisle: guessAisle(name) })
    setAdded(new Set(added).add(o.id))
  }

  const updated = s.fetchedAt ? new Date(s.fetchedAt).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' }) : null

  return (
    <>
      <div className="field-row">
        <p className="subtle">
          {s.status === 'loading' && 'Henter ugens tilbudsaviser …'}
          {s.status === 'error' && s.error}
          {s.status === 'ready' && `${s.matched.length} råvarer på tilbud · ${s.all.length} tilbud i alt${updated ? ` · hentet ${updated}` : ''}`}
        </p>
        <button className="icon-btn small" onClick={() => loadOffers(selected, true)} disabled={s.refreshing} aria-label="Hent tilbud igen">
          <Icon name="refresh" size={18} />
        </button>
      </div>
      {s.failed.length > 0 && s.status === 'ready' && (
        <p className="subtle">Kunne ikke hente {s.failed.map(chainName).join(', ')} lige nu.</p>
      )}

      {deals.length > 0 && !q && !chain && (
        <>
          <p className="filter-label">Retter der er billige denne uge</p>
          <div className="card-list">
            {deals.map(({ r, c }) => (
              <div key={r.id} className="deal">
                <RecipeCard recipe={r} onClick={() => onOpenRecipe(r.id)} />
                <span className="chip small offer">Spar {formatKr(c.saved)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="search-box">
        <Icon name="sog" size={20} />
        <input placeholder="Søg i tilbud, fx laks" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Søg i tilbud" />
        {q && (
          <button className="icon-btn small" onClick={() => setQ('')} aria-label="Ryd søgning">
            <Icon name="close" size={16} />
          </button>
        )}
      </div>
      <div className="chip-row scroll">
        <button className={`chip${onlyFood ? ' on' : ''}`} onClick={() => setOnlyFood(!onlyFood)}>
          Kun råvarer
        </button>
        {s.chains.map((c) => (
          <button key={c} className={`chip${chain === c ? ' on' : ''}`} onClick={() => setChain(chain === c ? null : c)}>
            {chainName(c)}
          </button>
        ))}
      </div>

      <ul className="offer-list">
        {list.slice(0, shown).map((o) => (
          <li key={o.id}>
            {o.image ? <img src={o.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="offer-img" />}
            <span className="offer-info">
              <span className="offer-title">{o.title}</span>
              <span className="meta">
                {chainName(o.chain)}
                {o.validTo && ` · til ${shortDate(fromKey(o.validTo))}`}
              </span>
              <span className="meta">
                <strong className="offer-price">{kr(o.price)} kr.</strong>
                {unitPriceText(o) && <span>{unitPriceText(o)}</span>}
                {'ratio' in o && o.ratio != null && o.ratio < 0.9 && <span className="chip small offer">−{Math.round((1 - o.ratio) * 100)}%</span>}
              </span>
            </span>
            <button className="icon-btn small" onClick={() => add(o)} disabled={added.has(o.id)} aria-label={`Sæt ${o.title} på indkøbslisten`}>
              <Icon name={added.has(o.id) ? 'check' : 'plus'} size={18} />
            </button>
          </li>
        ))}
      </ul>
      {list.length > shown && (
        <button className="btn ghost" onClick={() => setShown(shown + PAGE)}>
          Vis flere ({list.length - shown})
        </button>
      )}
      {s.status === 'ready' && !list.length && <p className="empty">Ingen tilbud matcher.</p>}
      <p className="subtle center">Tilbud fra Tjek / eTilbudsavis. Priserne kan afvige fra butikken.</p>
    </>
  )
}
