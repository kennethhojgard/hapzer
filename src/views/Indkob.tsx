import { useEffect, useRef, useState } from 'react'
import { IOS_HINT, MIC_BLOCKED, askMicrophone, isIOS, listen, speechSupported, spokenItems } from '../lib/speech'
import { askConfirm, showAlert } from '../components/Dialog'
import { useData, addShoppingItem, toggleShoppingItem, removeShoppingItem, clearChecked, clearShopping, generateShopping } from '../store'
import { aisleLabels, aisleOrder, formatBuyAmount, guessAisle, parseIngredientLine } from '../lib/ingredients'
import { shopTripKeys } from '../lib/shopDays'
import { ShopDaysPanel } from '../components/ShopDaysPanel'
import { Sheet } from '../components/Sheet'
import { ReceiptSheet } from '../components/ReceiptSheet'
import { Icon } from '../components/Icon'
import { IngredientIcon } from '../components/IngredientIcon'
import { offerFor } from '../lib/prices'
import { wantsOrganic } from '../lib/organic'
import { useOffers } from '../offers/offers'
import { TopBanner } from '../components/TopBanner'
import { StaplesCard } from '../components/StaplesCard'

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

export function Indkob() {
  const items = useData((d) => d.shopping)
  const shopDays = useData((d) => d.settings.shopDays)
  const organic = useData((d) => d.settings.planPrefs?.organic)
  const [receipt, setReceipt] = useState(false)
  const [settings, setSettings] = useState(false)
  const [tab, setTab] = useState<'indkob' | 'basis'>('indkob')
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const [skipped, setSkipped] = useState<string[]>([])
  const done = items.filter((i) => i.checked).length
  useOffers() // tegn listen igen, når tilbuddene ændres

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
    // Flere varer på én gang, fx dikteret med tastaturets mikrofon: "tandpasta, mælk og æg"
    const lines = /,|\s og\s/.test(text) ? spokenItems(text) : [text]
    ;(lines.length ? lines : [text]).forEach(addLine)
    setText('')
  }

  // Tale: "tandpasta, mælk og æg" bliver til tre varer
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const stopRef = useRef<() => void>(() => {})
  const speak = async () => {
    if (listening) return stopRef.current()
    setHeard('')
    setListening(true)
    if ((await askMicrophone()) === 'blocked') {
      setListening(false)
      return setHeard(MIC_BLOCKED)
    }
    stopRef.current = listen(
      (said) => {
        const lines = spokenItems(said)
        lines.forEach(addLine)
        setHeard(lines.length ? `Tilføjet: ${lines.join(', ')}` : `Jeg forstod ikke "${said}". Prøv igen.`)
      },
      (msg) => setHeard(msg),
      () => setListening(false),
      (partial) => setHeard(partial),
    )
  }
  // Genvejen "Tilføj med stemmen" (hold fingeren på app-ikonet) åbner #indkob/tale
  useEffect(() => {
    if (location.hash !== '#indkob/tale') return
    history.replaceState(null, '', '#indkob')
    if (speechSupported() && !isIOS()) void speak()
    else if (isIOS()) setHeard(IOS_HINT)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fromPlan = () => {
    // Faste indkøbsdage: aftenerne frem til næste indkøb. Ellers de næste 7 dage
    const { added: n, skipped: sk } = generateShopping(shopTripKeys(shopDays))
    setSkipped(sk)
    if (!n) showAlert(shopDays?.days.length ? 'Der er ingen retter i madplanen frem til næste indkøb.' : 'Der er ingen retter i madplanen de næste 7 dage.')
  }

  const copy = async () => {
    const lines = aisleOrder.flatMap((a) => {
      const group = items.filter((i) => i.aisle === a && !i.checked)
      if (!group.length) return []
      return [`${aisleLabels[a]}:`, ...group.map((i) => `- ${[formatBuyAmount(i.amount, i.unit), wantsOrganic(i.name, organic) ? `øko ${i.name}` : i.name].filter(Boolean).join(' ')}`), '']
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
    <section className="view">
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
        <button className={tab === 'basis' ? 'on' : ''} onClick={() => setTab('basis')}>
          Basisvarer
        </button>
      </div>

      {tab === 'basis' ? (
        <StaplesCard />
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
            {speechSupported() && (
              <button
                type="button"
                className={`btn secondary icon-only mic-btn${listening ? ' listening' : ''}`}
                aria-label={listening ? 'Stop' : 'Sig hvad der skal på listen'}
                onClick={() => void speak()}
              >
                <Icon name="mic" />
              </button>
            )}
            <button className="btn primary icon-only" aria-label="Tilføj">
              <Icon name="plus" />
            </button>
          </form>
          {(listening || heard) && (
            <p className="speech-hint" role="status">
              {listening ? (heard ? `Hører: ${heard} …` : 'Lytter … sig fx "tandpasta, mælk og æg". Tryk igen for at stoppe.') : heard}
            </p>
          )}

          <div className="action-row">
            <button className="btn secondary" onClick={fromPlan}>
              <Icon name="refresh" size={18} /> Fra madplan
            </button>
            <button className="btn secondary" onClick={copy} disabled={!items.length}>
              <Icon name={copied ? 'check' : 'list'} size={18} /> {copied ? 'Kopieret' : 'Kopiér liste'}
            </button>
          </div>

          {skipped.length > 0 && <p className="hint pantry-hint">Ikke med, fordi I altid har det hjemme: {skipped.join(', ')}.</p>}


          {items.length > 0 && (
            <div className="list-toolbar">
              <div className="progress" aria-hidden="true">
                <span style={{ width: `${(done / items.length) * 100}%` }} />
              </div>
              <button
                className="text-btn danger"
                onClick={() =>
                  void askConfirm('Fjern alle varer fra indkøbslisten?', {
                    ok: 'Fjern alt',
                  }).then((ok): unknown => ok && clearShopping())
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
                          {wantsOrganic(i.name, organic) ? (
                            <span className="shop-title">
                              {i.name} <span className="organic-tag">Øko</span>
                            </span>
                          ) : (
                            i.name
                          )}
                          {!i.checked && <OfferLine name={i.name} />}
                        </span>
                        {i.amount != null || i.unit ? <span className="shop-amount">{formatBuyAmount(i.amount, i.unit)}</span> : null}
                      </span>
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

          <button className="btn secondary full" onClick={() => setReceipt(true)}>
            <Icon name="check" size={18} /> Færdig med at handle? Gem kvitteringen
          </button>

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
                  }).then((ok): unknown => ok && clearShopping())
                }
              >
                Fjern alt
              </button>
            </div>
          )}
        </>
      )}
      {settings && (
        <Sheet title="Indstillinger for indkøb" onClose={() => setSettings(false)}>
          <ShopDaysPanel />
        </Sheet>
      )}
      {receipt && <ReceiptSheet onClose={() => setReceipt(false)} />}
    </section>
  )
}
