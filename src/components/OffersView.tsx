import { DateField } from './Pickers'
import { useEffect, useMemo, useState } from 'react'
import {
  addCustomOffer,
  addShoppingItem,
  defaultPortions,
  generateShopping,
  getData,
  pruneCustomOffers,
  removeCustomOffer,
  setMeal,
  updateSettings,
  useData,
  useRecipes,
  useSuitable,
} from '../store'
import { dealDay, type DealDay } from '../lib/dealDay'
import { hasShopDays, shopTripKeys } from '../lib/shopDays'
import { askConfirm } from './Dialog'
import { offerLeftoverFollowUp } from './leftoverFollowUp'
import { isLeftoverDish } from '../lib/leftovers'
import type { Recipe } from '../types'
import { useOffers } from '../offers/offers'
import { AUTO_CHAINS, loadAutoOffers, useAutoOffers } from '../offers/auto'
import { normalUnitPrice } from '../lib/prices'
import { chainName, chains, foodWasteChains, onlineShops, storeChains } from '../offers/chains'
import { keyFor } from '../offers/match'
import { loadFoodWaste, useFoodWaste, type FoodWasteItem } from '../offers/foodWaste'
import type { RawOffer } from '../offers/types'
import { recipeCost, formatKr } from '../lib/prices'
import { guessAisle } from '../lib/ingredients'
import { addDays, dayName, fromKey, shortDate, toKey } from '../lib/dates'
import { useSync } from '../sync/sync'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'
import { StoreBadge } from './StoreBadge'
import './household.css'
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
  const auto = useAutoOffers()

  useEffect(pruneCustomOffers, [])

  const plan = useData((d) => d.plan)
  const settings = useData((d) => d.settings)
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes])
  const suitable = useSuitable()

  // Retter der er billigst i forhold til normalt lige nu, og som kan nås, mens tilbuddet gælder
  const deals = useMemo(
    () =>
      recipes
        .filter((r) => suitable(r) && !isLeftoverDish(r))
        .map((r) => ({ r, c: recipeCost(r) }))
        .filter((x) => x.c.saved >= 5)
        .map((x) => ({ ...x, d: dealDay(x.r, plan, settings, byId) }))
        .filter((x) => !x.d.expired && !x.d.noTrip)
        .sort((a, b) => b.c.saved / b.c.total - a.c.saved / a.c.total)
        .slice(0, 5),
    // recipeCost ændrer sig, når tilbuddene gør
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recipes, s.matched, plan, settings, byId, suitable],
  )

  return (
    <>
      {deals.length > 0 && (
        <>
          <p className="filter-label">Retter der er billige denne uge</p>
          <div className="card-list">
            {deals.map(({ r, c, d }) => (
              <DealCard key={r.id} recipe={r} saved={c.saved} day={d} servings={defaultPortions(settings)} onOpen={() => onOpenRecipe(r.id)} />
            ))}
          </div>
        </>
      )}

      <div className="field-row">
        <p className="filter-label">Ugens tilbud</p>
        <button className="btn secondary nowrap" onClick={() => loadAutoOffers(true)} disabled={auto.status === 'loading'}>
          <Icon name="refresh" size={16} /> {auto.status === 'loading' ? 'Henter …' : 'Hent tilbud'}
        </button>
      </div>
      <AutoOffers />
      {(s.all.length > 0 || showForm) && <p className="filter-label">Egne tilbud</p>}
      {showForm && <OfferForm onDone={() => setShowForm(false)} />}
      {s.all.length > 0 && (
        <ul className="offer-list">
          {s.all.map((o) => {
            const m = s.matched.find((x) => x.id === o.id)
            return (
              <li key={o.id}>
                <span className="offer-icon">
                  <IngredientIcon name={o.title} />
                </span>
                <span className="offer-info">
                  <span className="offer-title">{o.title}</span>
                  <span className="meta offer-store">
                    <StoreBadge id={o.chain} />
                    <span>{[chainName(o.chain), o.validTo && `til ${shortDate(fromKey(o.validTo))}`].filter(Boolean).join(' · ')}</span>
                  </span>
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
      )}
      <button className="text-btn own-offer-btn" onClick={() => setShowForm(!showForm)}>
        {showForm ? 'Luk' : 'Har I set et tilbud et andet sted? Tast det selv ind'}
      </button>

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

const andList = (xs: string[]) => xs.join(', ').replace(/, ([^,]*)$/, ' og $1')

/** De gode tilbud fra husstandens kæder, hentet automatisk og holdt op mod appens normalpriser */
function AutoOffers() {
  const stores = useData((d) => d.settings.stores)
  const physical = storeChains(stores)
  const auto = useAutoOffers()
  const s = useOffers()
  const [all, setAll] = useState(false)
  const supported = physical.filter((c) => AUTO_CHAINS.includes(c))
  const missing = physical.filter((c) => !AUTO_CHAINS.includes(c))
  if (!physical.length) return <p className="subtle">Vælg de butikker, I handler i, under Indkøb → Indstillinger. Så henter appen ugens tilbud fra dem hver morgen.</p>
  if (!supported.length)
    return (
      <p className="subtle">
        Appen kan lige nu hente tilbud automatisk fra {andList(AUTO_CHAINS.map(chainName))}. Fra {andList(missing.map(chainName))} kan vi ikke hente dem: de fleste kæder lægger kun
        avisen ud som billeder, og dem må vi ikke hente.
      </p>
    )
  if (auto.status === 'error') return <p className="error">Tilbuddene kunne ikke hentes lige nu. Prøv igen om lidt.</p>
  if (!auto.file) return <p className="subtle">Henter ugens tilbud …</p>
  const when = new Date(auto.file.fetchedAt)
  const list = all ? s.best : s.best.slice(0, 12)
  return (
    <>
      <p className="subtle">
        {s.auto.length} tilbud fra {andList(supported.map(chainName))}, hentet {shortDate(when)} kl. {when.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })}.{' '}
        {s.best.length ? `${s.best.length} er klart billigere end normalt, og madplanen bruger dem.` : 'Ingen af dem er klart billigere end normalt.'}
        {missing.length > 0 && ` ${andList(missing.map(chainName))} kan vi ikke hente fra.`}
      </p>
      {list.length > 0 && (
        <ul className="offer-list">
          {list.map((o) => {
            const normal = o.unitPrice && o.unitPrice.per !== 'pak' ? normalUnitPrice(o.key, o.unitPrice.per) : undefined
            return (
              <li key={o.id}>
                <span className="offer-icon">
                  <IngredientIcon name={o.title} />
                </span>
                <span className="offer-info">
                  {o.url ? (
                    <a className="offer-title offer-link" href={o.url} target="_blank" rel="noopener noreferrer">
                      {o.title} <Icon name="external" size={14} />
                    </a>
                  ) : (
                    <span className="offer-title">{o.title}</span>
                  )}
                  <span className="meta offer-store">
                    <StoreBadge id={o.chain} />
                    <span>{[chainName(o.chain), o.description, o.validTo && `til ${shortDate(fromKey(o.validTo))}`].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="meta">
                    <strong className="offer-price">{kr(o.price)} kr.</strong>
                    {unitPriceText(o) && <span>{unitPriceText(o)}</span>}
                    {o.ratio != null && <span className="chip small offer">−{Math.round((1 - o.ratio) * 100)}%</span>}
                  </span>
                  {normal != null && o.unitPrice && (
                    <span className="hint">
                      Normalt ca. {kr(normal)} kr./{perLabel[o.unitPrice.per]}
                    </span>
                  )}
                </span>
                <button className="icon-btn small" onClick={() => addShoppingItem({ name: cap(o.key), aisle: guessAisle(o.key) })} aria-label={`Sæt ${o.title} på indkøbslisten`}>
                  <Icon name="plus" size={18} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {s.best.length > 12 && (
        <button className="text-btn" onClick={() => setAll(!all)}>
          {all ? 'Vis færre' : `Vis alle ${s.best.length}`}
        </button>
      )}
    </>
  )
}

/** En billig ret: hvor tilbuddene er, hvad I sparer, og en knap der lægger den på den dag, hvor det giver mening */
function DealCard({ recipe, saved, day, servings, onOpen }: { recipe: Recipe; saved: number; day: DealDay; servings: number; onOpen: () => void }) {
  const plan = useData((d) => d.plan)
  const [done, setDone] = useState<string>()
  const [listed, setListed] = useState(false)
  const settingsShop = useData((d) => hasShopDays(d.settings.shopDays))
  const stores = [...new Set(day.offers.map((o) => o.store).filter((x): x is string => !!x))]
  const names = day.names.map(cap)
  // Én linje pr. vare: tilbuddets navn i avisen, ellers ingrediensen
  const links = [...new Map(day.offers.map((o, i) => [o.match, { match: o.match, url: o.url, label: cap(o.title ?? names[i] ?? o.match) }])).values()]
  const label = (k: string) => {
    const d = fromKey(k)
    return `${dayName(d).toLowerCase()} ${shortDate(d)}`
  }
  const short = (k: string) => {
    const d = fromKey(k)
    return `${dayName(d).slice(0, 3).toLowerCase()}. ${shortDate(d)}`
  }
  const add = async () => {
    const key = day.key
    if (!key) return
    const old = plan[key]
    setMeal(key, { recipeId: recipe.id, servings: old?.servings ?? servings, eaters: old?.eaters, guests: old?.guests })
    setDone(key)
    const extra = await offerLeftoverFollowUp(key, recipe)
    const ok = await askConfirm(`${recipe.title} er lagt i madplanen ${label(key)}${extra ? `, og resteretten ${label(extra)}` : ''} Skal varerne på indkøbslisten?`, { ok: 'Ja tak', cancel: 'Nej tak', danger: false })
    if (!ok) return
    const st = getData()
    const hasPlanItems = st.shopping.some((i) => i.source === 'plan')
    const base = st.settings.shopFor?.length ? st.settings.shopFor : hasPlanItems ? shopTripKeys(st.settings.shopDays) : []
    generateShopping([...new Set([...base, key, ...(extra ? [extra] : [])])].sort())
    setListed(true)
  }
  const buyText = () => {
    if (!day.buy || !day.key) return ''
    const b = fromKey(day.buy)
    const when = day.buy === toKey(new Date()) ? 'i dag' : `${dayName(b).toLowerCase()} ${shortDate(b)}`
    return day.online ? `Bestil ${when}, så det er leveret til tiden` : `Køb ${when}${settingsShop ? ' på jeres indkøbsdag' : ''}`
  }
  return (
    <div className="deal-card">
      <RecipeCard recipe={recipe} onClick={onOpen} />
      <div className="deal-foot">
        <span className="deal-save">
          <span className="chip small offer">Spar {formatKr(saved)}</span>
          {/* Varerne linker til produktet hos kæden (Kenneth 27/12) */}
          <span className="deal-what">
            {links.slice(0, 3).map((o, i) => (
              <span key={o.match}>
                {i > 0 && ', '}
                {o.url ? (
                  <a className="offer-link" href={o.url} target="_blank" rel="noopener noreferrer">
                    {o.label} <Icon name="external" size={12} />
                  </a>
                ) : (
                  o.label
                )}
              </span>
            ))}
            {links.length > 3 ? ' m.fl.' : ''}
          </span>
        </span>
        {stores.length > 0 && (
          <span className="meta offer-store">
            {stores.map((n) => (
              <StoreBadge key={n} id={chainIdOf(n)} />
            ))}
            <span>
              {andList(stores)}
              {day.until ? ` · til ${shortDate(fromKey(day.until))}` : ''}
            </span>
          </span>
        )}
        {!done && !day.planned && day.key && buyText() && <span className="hint">{buyText()}</span>}
        {done || day.planned ? (
          <span className="deal-planned">
            <Icon name="check" size={16} /> I madplanen {label(done ?? day.planned!)}
            {listed ? ' og på indkøbslisten' : ''}
          </span>
        ) : day.key ? (
          <button className="btn secondary deal-add" onClick={add}>
            <Icon name="kalender" size={16} /> Læg i madplanen {short(day.key)}
          </button>
        ) : (
          <span className="hint">Ingen ledig dag, før tilbuddet slutter</span>
        )}
      </div>
    </div>
  )
}

const chainIdOf = (name: string) => [...chains, ...onlineShops].find((c) => c.name === name)?.id ?? name
