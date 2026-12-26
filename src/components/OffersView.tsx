import { DateField } from './Pickers'
import { useEffect, useMemo, useState } from 'react'
import { addCustomOffer, addShoppingItem, pruneCustomOffers, removeCustomOffer, updateSettings, useData, useRecipes } from '../store'
import { useOffers } from '../offers/offers'
import { chainName, chains, foodWasteChains } from '../offers/chains'
import { keyFor } from '../offers/match'
import { loadFoodWaste, useFoodWaste, type FoodWasteItem } from '../offers/foodWaste'
import type { RawOffer } from '../offers/types'
import { recipeCost, formatKr } from '../lib/prices'
import { guessAisle } from '../lib/ingredients'
import { addDays, fromKey, shortDate, toKey } from '../lib/dates'
import { useSync } from '../sync/sync'
import { Icon } from './Icon'
import { RecipeCard } from './RecipeCard'

const kr = (n: number) => n.toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const perLabel = { kg: 'kg', l: 'l', stk: 'stk', pak: '' } as const
const unitPriceText = (o: RawOffer) => (o.unitPrice && o.unitPrice.per !== 'pak' ? `${kr(o.unitPrice.value)} kr./${perLabel[o.unitPrice.per]}` : '')
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "500 g", "1,5 kg", "4 stk" → mængde og enhed */
const parseAmount = (t: string): { amount?: number; unit?: string } => {
  const m = t
    .trim()
    .toLowerCase()
    .match(/^(\d+(?:[.,]\d+)?)\s*(g|gram|kg|kilo|ml|cl|dl|l|liter|stk)?\.?$/)
  if (!m) return {}
  return { amount: parseFloat(m[1].replace(',', '.')), unit: m[2] ?? 'stk' }
}

/** Ugens tilbud: egne tilbud fra aviserne, madspild nær jer og de retter der bliver billige af dem */
export function OffersView({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const s = useOffers()
  const recipes = useRecipes()
  const [showForm, setShowForm] = useState(false)

  useEffect(pruneCustomOffers, [])

  // Retter der er billigst i forhold til normalt lige nu
  const deals = useMemo(
    () =>
      recipes
        .map((r) => ({ r, c: recipeCost(r) }))
        .filter((x) => x.c.saved >= 5)
        .sort((a, b) => b.c.saved / b.c.total - a.c.saved / a.c.total)
        .slice(0, 5),
    // recipeCost ændrer sig, når tilbuddene gør
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recipes, s.matched],
  )

  return (
    <>
      {deals.length > 0 && (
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

      <div className="field-row">
        <p className="filter-label">Ugens tilbud</p>
        <button className="btn secondary" onClick={() => setShowForm(!showForm)}>
          <Icon name={showForm ? 'close' : 'plus'} size={16} /> {showForm ? 'Luk' : 'Tilføj tilbud'}
        </button>
      </div>
      {showForm && <OfferForm onDone={() => setShowForm(false)} />}
      {s.all.length > 0 ? (
        <ul className="offer-list">
          {s.all.map((o) => {
            const m = s.matched.find((x) => x.id === o.id)
            return (
              <li key={o.id}>
                <span className="offer-info">
                  <span className="offer-title">{o.title}</span>
                  <span className="meta">{[chainName(o.chain), o.validTo && `til ${shortDate(fromKey(o.validTo))}`].filter(Boolean).join(' · ')}</span>
                  <span className="meta">
                    <strong className="offer-price">{kr(o.price)} kr.</strong>
                    {unitPriceText(o) && <span>{unitPriceText(o)}</span>}
                    {m?.ratio != null && m.ratio < 0.95 && <span className="chip small offer">−{Math.round((1 - m.ratio) * 100)}%</span>}
                  </span>
                  {!m && <span className="hint">Bruges ikke i madplanen (kender ikke varen)</span>}
                  {m && o.unitPrice?.per === 'pak' && <span className="hint">Skriv mængden, så madplanen kan regne med prisen</span>}
                </span>
                <button className="icon-btn small subtle" onClick={() => removeCustomOffer(o.id)} aria-label={`Slet tilbud ${o.title}`}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        !showForm && (
          <p className="subtle">
            Ser I et godt tilbud i en avis, så tast det ind her. Madplanen foreslår retter med varen, og indkøbslisten viser hvor den er billig. Hele husstanden kan se tilbuddene.
          </p>
        )
      )}

      <FoodWasteSection />
    </>
  )
}

function OfferForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [amount, setAmount] = useState('')
  const physical = useData((d) => d.settings.stores?.physical) ?? []
  const mine = chains.filter((c) => physical.includes(c.id))
  const others = chains.filter((c) => !physical.includes(c.id))
  const opt = (c: { id: string; name: string }) => (
    <option key={c.id} value={c.id}>
      {c.name}
    </option>
  )
  const [chain, setChain] = useState(() => (mine.length === 1 ? mine[0].id : ''))
  const [validTo, setValidTo] = useState(() => toKey(addDays(new Date(), 6)))
  const parsed = parseAmount(amount)
  const priceNum = parseFloat(price.replace(',', '.'))
  const known = name.trim() ? keyFor(name) : undefined
  const ok = !!name.trim() && priceNum > 0 && (!amount.trim() || !!parsed.amount)

  return (
    <form
      className="panel form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok) return
        addCustomOffer({ name: cap(name.trim()), price: priceNum, ...parsed, chain: chain || undefined, validTo: validTo || undefined })
        onDone()
      }}
    >
      <label>
        Vare
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Fx hakket oksekød" autoFocus />
        {name.trim() && <span className="hint">{known ? `Madplanen regner med det som “${known}”` : 'Kender ikke varen, men den gemmes alligevel'}</span>}
      </label>
      <div className="grid-2">
        <label>
          Pris (kr.)
          <input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="39" />
        </label>
        <label>
          Mængde
          <input className="input" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="500 g" />
        </label>
      </div>
      <div className="grid-2">
        <label>
          Butik
          <select className="input" value={chain} onChange={(e) => setChain(e.target.value)}>
            <option value="">Vælg</option>
            {mine.length > 0 && (
              <optgroup label="Jeres butikker">
                {mine.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )}
            {mine.length ? <optgroup label="Andre">{others.map(opt)}</optgroup> : others.map(opt)}
          </select>
        </label>
        <label>
          Gælder til
          <DateField value={validTo} onChange={(v) => setValidTo(v)} />
        </label>
      </div>
      {amount.trim() && !parsed.amount && <p className="error">Skriv mængden som fx 500 g, 1 kg, 1 l eller 4 stk.</p>}
      <button className="btn primary" disabled={!ok}>
        Gem tilbud
      </button>
    </form>
  )
}

/** Nedsatte varer med kort holdbarhed fra Netto, Føtex og Bilka nær jer */
function FoodWasteSection() {
  const zip = useData((d) => d.settings.offerZip)
  const physical = useData((d) => d.settings.stores?.physical) ?? []
  const fw = useFoodWaste()
  // Kun jeres egne kæder, når I har valgt nogen under Mine butikker
  const wanted = physical.filter((c) => foodWasteChains.includes(c))
  const shown = physical.length ? fw.stores.filter((st) => wanted.includes(st.brand.toLowerCase())) : fw.stores
  const { phase } = useSync()
  const [draft, setDraft] = useState(zip ?? '')
  const [open, setOpen] = useState<string | null>(null)
  const [added, setAdded] = useState<Set<string>>(new Set())
  const online = phase === 'ready'

  useEffect(() => {
    if (online && zip) loadFoodWaste(zip)
  }, [online, zip])

  const add = (it: FoodWasteItem, key: string) => {
    const k = keyFor(it.title)
    const name = k ? cap(k) : it.title
    addShoppingItem({ name, aisle: guessAisle(name) })
    setAdded(new Set(added).add(key))
  }

  const ready = online && zip && fw.zip === zip

  return (
    <>
      <div className="field-row">
        <p className="filter-label">Madspild nær jer</p>
        {zip && online && (
          <button className="icon-btn small" onClick={() => loadFoodWaste(zip, true)} aria-label="Hent madspild igen">
            <Icon name="refresh" size={18} />
          </button>
        )}
      </div>
      <p className="subtle">
        Nedsatte varer med kort holdbarhed i{' '}
        {physical.length && wanted.length
          ? wanted
              .map(chainName)
              .join(', ')
              .replace(/, ([^,]*)$/, ' og $1')
          : 'Netto, Føtex og Bilka'}
        . Køb dem til de næste par dage.
      </p>
      {physical.length > 0 && !wanted.length && <p className="subtle">Madspild findes kun for Netto, Føtex og Bilka, og ingen af dem er valgt under Mine butikker.</p>}
      {!online && <p className="subtle">Kræver at I er logget ind i en husstand.</p>}
      {online && (
        <form
          className="add-row"
          onSubmit={(e) => {
            e.preventDefault()
            if (/^\d{4}$/.test(draft)) updateSettings({ offerZip: draft })
          }}
        >
          <input className="input" inputMode="numeric" maxLength={4} placeholder="Postnummer" value={draft} onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))} />
          <button className="btn secondary" disabled={!/^\d{4}$/.test(draft) || draft === zip}>
            Gem
          </button>
        </form>
      )}
      {online && zip && fw.status === 'loading' && <p className="subtle">Henter madspild-tilbud …</p>}
      {online && zip && fw.error && <p className="error">{fw.error}</p>}
      {ready && fw.status === 'ready' && !shown.length && (!physical.length || wanted.length > 0) && <p className="empty">Ingen madspild-tilbud lige nu.</p>}
      {ready &&
        shown.map((st) => (
          <div key={st.id} className="aisle">
            <button className="store-head" onClick={() => setOpen(open === st.id ? null : st.id)} aria-expanded={open === st.id}>
              <span className="offer-info">
                <strong>{st.name}</strong>
                <span className="meta">{st.address}</span>
              </span>
              <span className="chip small">{st.items.length} varer</span>
            </button>
            {open === st.id && (
              <ul className="offer-list">
                {st.items.map((it, i) => {
                  const key = `${st.id}:${i}`
                  return (
                    <li key={key}>
                      {it.image ? <img src={it.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="offer-img" />}
                      <span className="offer-info">
                        <span className="offer-title">{it.title}</span>
                        <span className="meta">
                          <strong className="offer-price">{kr(it.price)} kr.</strong>
                          {it.before ? <s>{kr(it.before)}</s> : null}
                          {it.percent ? <span className="chip small offer">−{Math.round(it.percent)}%</span> : null}
                        </span>
                        {it.until && <span className="hint">Til {new Date(it.until).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' })}</span>}
                      </span>
                      <button className="icon-btn small" onClick={() => add(it, key)} disabled={added.has(key)} aria-label={`Sæt ${it.title} på indkøbslisten`}>
                        <Icon name={added.has(key) ? 'check' : 'plus'} size={18} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ))}
    </>
  )
}
