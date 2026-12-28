import { FridgeFinder } from '../components/FridgeFinder'
import { atHome, homeOf } from '../lib/fridge'
import { useMemo, useState } from 'react'
import { splitItems } from '../lib/itemList'
import { askConfirm, showAlert } from '../components/Dialog'
import { useRecipes, useSuitable, useData, shoppingNow, parentSwaps, addShoppingItem, toggleShoppingItem, removeShoppingItem, clearChecked, clearShopping, generateShopping, removeDishItems, setMeal, getData } from '../store'
import { aisleLabels, aisleOrder, cap, formatBuyAmount, guessAisle, parseIngredientLine } from '../lib/ingredients'
import { packFor } from '../lib/buyable'
import { restIdea } from '../lib/restIdea'
import { dayName, fromKey, shortDate, toKey } from '../lib/dates'
import { shopTripKeys } from '../lib/shopDays'
import { ShopDaysPanel } from '../components/ShopDaysPanel'
import { askUseInstead } from '../components/StapleStock'
import { MyStoresPanel } from '../components/MyStoresPanel'
import { Sheet } from '../components/Sheet'
import { ReceiptSheet } from '../components/ReceiptSheet'
import { Icon } from '../components/Icon'
import { IngredientIcon } from '../components/IngredientIcon'
import { suggestPool, suggestItems } from '../lib/itemSuggest'
import { hardToFind, pandasiaSearch } from '../data/substitutes'
import { offerFor } from '../lib/prices'
import { wantsOrganic } from '../lib/organic'
import { useOffers } from '../offers/offers'
import { TopBanner } from '../components/TopBanner'
import { OffersView } from '../components/OffersView'
import { ShopMode } from '../components/ShopMode'
import { ShopForCard } from '../components/ShopForCard'
import { BestStoreCard } from '../components/BestStoreCard'

const kr = (n: number) =>
  n.toLocaleString('da-DK', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })
const per = { kg: 'kg', l: 'l', stk: 'stk', pak: 'pk' } as const

/** Ugens bedste tilbud på varen, hvis der er et */
function OfferLine({ name }: { name: string }) {
  const o = offerFor(name)
  if (!o) return null
  return (
    <span className="shop-offer">
      {o.store ? `Tilbud i ${o.store}` : 'På tilbud'}: {kr(o.price)} kr./
      {per[o.per]}
      {o.normal ? ` (normalt ca. ${Math.round(o.normal)})` : ''}
    </span>
  )
}

export function Indkob({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const items = useData((d) => d.shopping)
  const shopDays = useData((d) => d.settings.shopDays)
  const organic = useData((d) => d.settings.planPrefs?.organic)
  const [receipt, setReceipt] = useState(false)
  const [shopping, setShopping] = useState(() => location.hash === '#indkob/handler')
  const [settings, setSettings] = useState(() => location.hash === '#indkob/indstillinger')
  const shopRecipes = useData((d) => d.settings.shopRecipes)
  const [altFor, setAltFor] = useState<string | null>(null)
  const usesPandasia = useData((d) => d.settings.stores?.online?.includes('pandasia'))
  const [tab, setTab] = useState<'indkob' | 'tilbud' | 'koel'>(() =>
    ['#indkob/koel', '#indkob/fryser', '#indkob/basis'].includes(location.hash) ? 'koel' : ['#tilbud', '#indkob/tilbud'].includes(location.hash) ? 'tilbud' : 'indkob',
  )
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const [undo, setUndo] = useState<{ text: string; run: () => void } | null>(null)
  const [skipped, setSkipped] = useState<string[]>([])
  const done = items.filter((i) => i.checked).length
  const allSettings = useData((d) => d.settings)
  const freezer = allSettings.freezer
  const fridge = useMemo(() => homeOf(allSettings), [allSettings])
  const home = (name: string) => atHome(name, fridge, freezer)
  useOffers() // tegn listen igen, når tilbuddene ændres
  const recipes = useRecipes()
  const suitable = useSuitable()
  const plan = useData((d) => d.plan)
  const servings = useData((d) => d.settings.defaultServings) || 4
  const pool = useMemo(() => suggestPool(recipes), [recipes])
  // Forslag gælder det sidste, der skrives (efter komma/og), og beholder en mængde som "2 "
  const lastPart = text.split(/,|\s og\s/).pop() ?? ''
  const typed = parseIngredientLine(lastPart)
  const suggestions = useMemo(() => suggestItems(pool, typed.name), [pool, typed.name])
  const pick = (name: string) => {
    const before = text.slice(0, text.length - lastPart.length)
    const amount = lastPart.trim().slice(0, lastPart.trim().length - typed.name.length).trim()
    ;(before ? splitItems(before) : []).forEach(addLine)
    addLine(amount ? `${amount} ${name}` : name)
    setText('')
  }
  // Retter der allerede står i madplanen fra i dag og frem, foreslås ikke som "brug resten"
  const planned = useMemo(() => {
    const today = toKey(new Date())
    return new Set(Object.entries(plan).filter(([k, m]) => k >= today && m.recipeId).map(([, m]) => m.recipeId!))
  }, [plan])
  // Første dag, før resten bliver dårlig, hvor en ret kan lægges ind: tom dag eller et automatisk forslag
  const freeDayFor = (keep: number) => {
    const now = new Date()
    for (let n = 1; n <= keep; n++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n)
      const k = toKey(d)
      const m = plan[k]
      if (!m || (m.auto && !m.away && !m.note)) return k
    }
    return undefined
  }
  const useRest = async (recipeId: string, title: string, key: string) => {
    const d = fromKey(key)
    const day = `${dayName(d)} ${shortDate(d)}`
    const ok = await askConfirm(`Læg ${title} i madplanen ${day}? Så bliver resten brugt, før den bliver dårlig, og indkøbslisten opdateres.`, {
      ok: 'Ja, læg den ind',
      cancel: 'Nej tak',
      danger: false,
    })
    if (!ok) return
    const old = plan[key]
    setMeal(key, { recipeId, servings: old?.servings ?? servings, eaters: old?.eaters, guests: old?.guests })
    const st = getData()
    const base = st.settings.shopFor ?? shopTripKeys(st.settings.shopDays)
    generateShopping([...new Set([...base, key])].sort())
  }
  const restLine = (i: (typeof items)[number]) => {
    const pack = packFor(i.name, i.amount, i.unit)
    if (!pack?.rest) return null
    // En idé vises kun, hvis der er en ledig dag, før resten bliver dårlig (Kenneth 27/12: ellers giver den ingen mening)
    const day = pack.keep ? freeDayFor(pack.keep) : undefined
    const idea = day && pack.key && pack.restX ? restIdea(pack.key, pack.restX, recipes, planned, (r) => suitable(r), servings) : undefined
    return (
      <>
        <span className="shop-rest">
          {pack.rest} til overs{pack.keep ? `, holder ${pack.keep} dage` : ''}
        </span>
        {idea && day && (
          <span className="shop-rest-idea">
            <span>
              <Icon name="refresh" size={13} /> Resten passer til{' '}
              <button
                className="shop-rest-link"
                onClick={(e) => {
                  e.stopPropagation()
                  onOpenRecipe(idea.id)
                }}
              >
                {idea.title}
              </button>
            </span>
            <button
              className="shop-rest-add"
              onClick={(e) => {
                e.stopPropagation()
                void useRest(idea.id, idea.title, day)
              }}
            >
              Læg på {dayName(fromKey(day)).slice(0, 3)}.
            </button>
          </span>
        )}
      </>
    )
  }

  const addLine = (line: string) => {
    const ing = parseIngredientLine(line)
    addShoppingItem({
      name: ing.name,
      amount: ing.amount,
      unit: ing.unit,
      aisle: guessAisle(ing.name),
    })
  }

  const add = () => {
    if (!text.trim()) return
    // Flere varer på én gang: "tandpasta, mælk og æg"
    const lines = /,|\s og\s/.test(text) ? splitItems(text) : [text]
    ;(lines.length ? lines : [text]).forEach(addLine)
    setText('')
  }


  const fromPlan = async () => {
    setUndo(null)
    // Faste indkøbsdage: aftenerne frem til næste indkøb. Ellers de næste 7 dage
    const { added: n, skipped: sk } = generateShopping(shopTripKeys(shopDays))
    setSkipped(sk)
    // "Du har pasta derhjemme. Vil du bruge det i stedet for fusilli?"
    const fresh = shoppingNow().filter((i) => i.source === 'plan' && !i.checked)
    const swaps = parentSwaps(fresh.map((i) => i.name))
    if (swaps.size) {
      const yes = await askUseInstead(swaps)
      fresh.filter((i) => yes.has(i.name)).forEach((i) => removeShoppingItem(i.id))
      if (yes.size) setSkipped([...sk, ...[...yes].map((x) => `${x.toLowerCase()} (I bruger ${swaps.get(x)})`)])
    }
    if (!n) showAlert(shopDays?.days.length ? 'Der er ingen retter i madplanen frem til næste indkøb.' : 'Der er ingen retter i madplanen de næste 7 dage.')
  }

  const copy = async () => {
    const lines = aisleOrder.flatMap((a) => {
      const group = items.filter((i) => i.aisle === a && !i.checked)
      if (!group.length) return []
      return [`${aisleLabels[a]}:`, ...group.map((i) => `- ${[formatBuyAmount(i.amount, i.unit, i.name), wantsOrganic(i.name, organic) ? `øko ${i.name}` : i.name].filter(Boolean).join(' ')}`), '']
    })
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showAlert('Kunne ikke kopiere listen.')
    }
  }

  return (
    <section className="view fill">
      <TopBanner
        image="indkob"
        eyebrow="Indkøbsliste"
        title="Indkøb"
        subtitle={items.length ? `${done} af ${items.length} i kurven` : 'Listen er tom'}
        actions={
          <button className="banner-btn primary" onClick={() => setSettings(true)} aria-label="Indstillinger for indkøb">
            <Icon name="settings" />
          </button>
        }
      />

      <div className="segmented">
        <button className={tab === 'indkob' ? 'on' : ''} onClick={() => setTab('indkob')}>
          Indkøb
        </button>
        <button className={tab === 'tilbud' ? 'on' : ''} onClick={() => setTab('tilbud')}>
          Tilbud
        </button>
        <button className={tab === 'koel' ? 'on' : ''} onClick={() => setTab('koel')}>
          Derhjemme
        </button>
      </div>

      {tab === 'tilbud' ? (
        <OffersView onOpenRecipe={onOpenRecipe} />
      ) : tab === 'koel' ? (
        <FridgeFinder onOpenRecipe={onOpenRecipe} />
      ) : (
        <>
          <form
            className="add-row"
            onSubmit={(e) => {
              e.preventDefault()
              add()
            }}
          >
            <input className="input" placeholder="Tilføj vare, fx 2 l mælk" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn primary icon-only" aria-label="Tilføj">
              <Icon name="plus" />
            </button>
          </form>
          {suggestions.length > 0 && (
            <ul className="suggest-list" aria-label="Forslag">
              {suggestions.map((n) => (
                <li key={n}>
                  <button type="button" onClick={() => pick(n)}>
                    <IngredientIcon name={n} size="small" />
                    <span className="suggest-name">{cap(n)}</span>
                    <Icon name="plus" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="action-row shop-actions">
            <button className="btn secondary" onClick={fromPlan}>
              <Icon name="refresh" size={18} /> Fra madplan
            </button>
            {items.length - done > 0 && (
              <button className="btn primary shop-now-btn" onClick={() => setShopping(true)}>
                <Icon name="indkob" size={18} /> Jeg handler nu
              </button>
            )}
          </div>

          {(items.some((i) => i.source === 'plan') || !!shopRecipes?.length) && items.length > 0 && (
            <ShopForCard
              onOpenRecipe={onOpenRecipe}
              onRemove={(r, day) => {
                const { removed, less, undo: run } = removeDishItems(r.id, day)
                setUndo({ text: `${removed === 1 ? '1 vare' : `${removed} varer`} til ${r.title.replace(/ \(.*\)$/, '')} er taget af listen.${less ? ` ${less === 1 ? '1 vare' : `${less} varer`} bruges også til andet og er kun skruet ned.` : ''}`, run })
              }}
            />
          )}
          {undo && (
            <p className="next-week-undo" role="status">
              <span>{undo.text}</span>
              <button
                className="text-btn small"
                onClick={() => {
                  undo.run()
                  setUndo(null)
                }}
              >
                Fortryd
              </button>
            </p>
          )}
          <BestStoreCard />

          {skipped.length > 0 && <p className="hint pantry-hint">Ikke med, fordi I har det derhjemme: {skipped.join(', ')}.</p>}


          {items.length > 0 && (
            <div className="list-toolbar">
              <div className="progress" aria-hidden="true">
                <span style={{ width: `${(done / items.length) * 100}%` }} />
              </div>
              <button className="text-btn" onClick={copy}>
                <Icon name={copied ? 'check' : 'list'} size={16} /> {copied ? 'Kopieret' : 'Kopiér'}
              </button>
              <button
                className="text-btn danger"
                onClick={() =>
                  void askConfirm('Fjern alle varer fra indkøbslisten?', {
                    ok: 'Fjern alt',
                  }).then((ok): unknown => ok && (setUndo(null), clearShopping()))
                }
              >
                <Icon name="trash" size={16} /> Fjern alt
              </button>
            </div>
          )}

          {aisleOrder.map((a) => {
            const group = items.filter((i) => i.aisle === a).sort((x, y) => Number(x.checked) - Number(y.checked))
            if (!group.length) return null
            return (
              <div key={a} className="aisle">
                <h3>{aisleLabels[a]}</h3>
                <ul className="shop-list">
                  {group.map((i) => (
                    <li key={i.id} className={i.checked ? 'checked' : ''}>
                      <button className="check" onClick={() => toggleShoppingItem(i.id)} aria-pressed={i.checked} aria-label={`Afkryds ${i.name}`}>
                        {i.checked && <Icon name="check" size={16} />}
                      </button>
                      <span className="shop-name" onClick={() => toggleShoppingItem(i.id)}>
                        <IngredientIcon name={i.name} size="small" />
                        <span className="shop-label">
                          {wantsOrganic(i.name, organic) || (!i.checked && home(i.name)) ? (
                            <span className="shop-title">
                              {cap(i.name)} {wantsOrganic(i.name, organic) && <span className="organic-tag">Øko</span>}
                              {!i.checked && home(i.name) && <span className="home-tag">{home(i.name) === 'køl' ? 'Derhjemme' : 'I fryseren'}</span>}
                            </span>
                          ) : (
                            cap(i.name)
                          )}
                          {!i.checked && <OfferLine name={i.name} />}
                          {!i.checked && restLine(i)}
                        </span>
                        {i.amount != null || i.unit ? <span className="shop-amount">{formatBuyAmount(i.amount, i.unit, i.name)}</span> : null}
                      </span>
                      {!i.checked && hardToFind(i.name) && (
                        <button className="alt-btn" onClick={() => setAltFor(i.name)} aria-label={`Svær at finde? Se alternativ til ${i.name}`}>
                          ?
                        </button>
                      )}
                      <button className="icon-btn small subtle" onClick={() => removeShoppingItem(i.id)} aria-label={`Fjern ${i.name}`}>
                        <Icon name="close" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}

          {!items.length && (
            <div className="empty-state">
              <Icon name="indkob" size={40} />
              <p>Tryk “Fra madplan”, så samles og sorteres alle ingredienser fra madplanen efter butikkens afdelinger.</p>
            </div>
          )}

          {items.length > 0 && (
            <div className="action-row">
              <button className="btn ghost" onClick={clearChecked} disabled={!done}>
                Fjern afkrydsede
              </button>
              <button
                className="btn ghost danger"
                onClick={() =>
                  void askConfirm('Fjern alle varer fra indkøbslisten?', {
                    ok: 'Fjern alt',
                  }).then((ok): unknown => ok && (setUndo(null), clearShopping()))
                }
              >
                Fjern alt
              </button>
            </div>
          )}

          {/* Nederst på siden, lige over bundmenuen */}
          <button className="btn secondary full receipt-btn" onClick={() => setReceipt(true)}>
            <Icon name="check" size={18} /> Færdig? Gem kvitteringen
          </button>
        </>
      )}
      {altFor && (() => {
        const h = hardToFind(altFor)!
        return (
          <Sheet title={cap(altFor)} onClose={() => setAltFor(null)}>
            <p>Kan den være svær at finde i jeres butik, kan I bruge <strong>{h.alt}</strong> i stedet.</p>
            {h.asia &&
              (usesPandasia ? (
                <a className="btn primary" href={pandasiaSearch(altFor)} target="_blank" rel="noopener">
                  Søg efter den hos Pandasia
                </a>
              ) : (
                <p className="hint">Den fås i asiatiske butikker. Vælg Pandasia under Mine butikker, så kan du søge efter den derfra.</p>
              ))}
          </Sheet>
        )
      })()}
      {settings && (
        <Sheet title="Indstillinger for indkøb" onClose={() => setSettings(false)}>
          <MyStoresPanel />
          <ShopDaysPanel />
        </Sheet>
      )}
      {shopping && (
        <ShopMode
          onClose={() => setShopping(false)}
          onReceipt={() => {
            setShopping(false)
            setReceipt(true)
          }}
        />
      )}
      {receipt && <ReceiptSheet onClose={() => setReceipt(false)} />}
    </section>
  )
}
