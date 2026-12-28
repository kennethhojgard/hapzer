import { useEffect, useMemo, useRef, useState } from 'react'
import { clearChecked, toggleShoppingItem, useData } from '../store'
import { aisleLabels, aisleOrder, cap, formatBuyAmount } from '../lib/ingredients'
import { packFor } from '../lib/buyable'
import { wantsOrganic } from '../lib/organic'
import { atHome, homeOf } from '../lib/fridge'
import { displayName, useSync } from '../sync/sync'
import { IngredientIcon } from './IngredientIcon'
import { shopItemIcon } from '../lib/staples'
import { Icon } from './Icon'
import './cookmode.css'
import './shopmode.css'

type WakeLock = { release: () => Promise<void> }
type WakeNav = Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLock> } }

/** Hold skærmen tændt, mens man handler */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLock | undefined
    let off = false
    const grab = () => {
      if (document.visibilityState !== 'visible') return
      ;(navigator as WakeNav).wakeLock
        ?.request('screen')
        .then((l) => {
          if (off) void l.release()
          else lock = l
        })
        .catch(() => {})
    }
    grab()
    document.addEventListener('visibilitychange', grab)
    return () => {
      off = true
      document.removeEventListener('visibilitychange', grab)
      void lock?.release()
    }
  }, [])
}

/**
 * "Jeg handler nu": hele skærmen, store rækker sorteret efter butikkens afdelinger.
 * Afkrydsning gemmes med det samme og deles live med resten af husstanden.
 */
export function ShopMode({ onClose, onReceipt }: { onClose: () => void; onReceipt: () => void }) {
  const items = useData((d) => d.shopping)
  const organic = useData((d) => d.settings.planPrefs?.organic)
  const settings = useData((d) => d.settings)
  const freezer = settings.freezer
  const fridge = useMemo(() => homeOf(settings), [settings])
  const { session } = useSync()
  const me = session ? displayName(session) : undefined
  const [undo, setUndo] = useState<{ id: string; name: string } | null>(null)
  const undoTimer = useRef<number | undefined>(undefined)
  useWakeLock()

  // Luk med telefonens tilbage-knap i stedet for at forlade appen
  useEffect(() => {
    history.pushState({ shopMode: true }, '')
    const back = () => onClose()
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [onClose])
  const close = () => {
    if (history.state?.shopMode) history.back()
    else onClose()
  }

  const done = items.filter((i) => i.checked).length
  const left = items.length - done

  const tap = (id: string, name: string, checked: boolean) => {
    toggleShoppingItem(id, me)
    window.clearTimeout(undoTimer.current)
    if (checked) return setUndo(null)
    setUndo({ id, name })
    undoTimer.current = window.setTimeout(() => setUndo(null), 4000)
    navigator.vibrate?.(15)
  }

  const groups = aisleOrder
    .map((a) => ({ a, open: items.filter((i) => i.aisle === a && !i.checked) }))
    .filter((g) => g.open.length)
  const inCart = items.filter((i) => i.checked)

  return (
    <div className="shopmode" role="dialog" aria-label="Jeg handler nu">
      <div className="shopmode-top">
        <button className="cook-close" onClick={close} aria-label="Luk">
          <Icon name="close" size={22} />
        </button>
        <div className="shopmode-count">
          <strong>{left ? `${left} tilbage` : 'Alt er i kurven'}</strong>
          <span>
            {done} af {items.length} i kurven
          </span>
        </div>
      </div>
      <div className="cook-progress" aria-hidden="true">
        <span style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} />
      </div>

      <div className="shopmode-list">
        {!items.length && <p className="shopmode-empty">Indkøbslisten er tom.</p>}

        {items.length > 0 && !left && (
          <div className="shopmode-done">
            <span className="shopmode-done-icon">
              <Icon name="check" size={34} />
            </span>
            <h2>Alt er i kurven</h2>
            <p>God tur til kassen. Gem kvitteringen bagefter, så bliver priserne i appen mere præcise.</p>
            <button
              className="btn primary full"
              onClick={() => {
                close()
                onReceipt()
              }}
            >
              <Icon name="camera" size={18} /> Gem kvitteringen
            </button>
            <button
              className="btn secondary full"
              onClick={() => {
                clearChecked()
                close()
              }}
            >
              Ryd listen og afslut
            </button>
          </div>
        )}

        {groups.map(({ a, open }) => (
          <section key={a} className="shopmode-aisle">
            <h3>{aisleLabels[a]}</h3>
            <ul>
              {open.map((i) => (
                <li key={i.id}>
                  <button className="shopmode-row" onClick={() => tap(i.id, i.name, false)}>
                    <span className="shopmode-box" aria-hidden="true" />
                    <IngredientIcon name={i.name} icon={shopItemIcon(i.name, i.aisle)} />
                    <span className="shopmode-name">
                      {cap(i.name)}
                      {wantsOrganic(i.name, organic) && <span className="organic-tag">Øko</span>}
                      {atHome(i.name, fridge, freezer) && <span className="home-tag">{atHome(i.name, fridge, freezer) === 'køl' ? 'Derhjemme' : 'I fryseren'}</span>}
                      {packFor(i.name, i.amount, i.unit)?.rest && <span className="shop-rest">{packFor(i.name, i.amount, i.unit)!.rest} til overs</span>}
                    </span>
                    {(i.amount != null || i.unit) && <span className="shopmode-amount">{formatBuyAmount(i.amount, i.unit, i.name)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {inCart.length > 0 && (
          <section className="shopmode-aisle shopmode-cart">
            <h3>I kurven ({inCart.length})</h3>
            <ul>
              {inCart.map((i) => (
                <li key={i.id}>
                  <button className="shopmode-row checked" onClick={() => tap(i.id, i.name, true)} aria-label={`Tag ${i.name} ud af kurven`}>
                    <span className="shopmode-box" aria-hidden="true">
                      <Icon name="check" size={18} />
                    </span>
                    <span className="shopmode-name">
                      {cap(i.name)}
                      {i.checkedBy && i.checkedBy !== me && <span className="shopmode-by">af {i.checkedBy}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {undo && (
        <div className="shopmode-undo" role="status">
          <span>{cap(undo.name)} er i kurven</span>
          <button
            className="text-btn"
            onClick={() => {
              toggleShoppingItem(undo.id)
              setUndo(null)
            }}
          >
            Fortryd
          </button>
        </div>
      )}
    </div>
  )
}
