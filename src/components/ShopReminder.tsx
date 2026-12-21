import { useEffect, useState } from 'react'
import { updateShopDays, useData } from '../store'
import { useSync } from '../sync/sync'
import { enablePush, refreshPushStatus, updatePushPrefs, usePush } from '../push/push'
import { weekdayLabels, weekdayOrder } from '../lib/shopDays'
import { Icon } from './Icon'
import './shopping-extras.css'

const dayList = (days: number[]) => {
  const names = weekdayOrder.filter((d) => days.includes(d)).map((d) => weekdayLabels[d].toLowerCase())
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} og ${names[names.length - 1]}` : names[0] ?? ''
}

/**
 * Påmindelse om at handle ind, øverst i Indkøb. Bruger de faste indkøbsdage og
 * telefonens notifikationer (de samme som under Profil).
 */
export function ShopReminder() {
  const shopDays = useData((d) => d.settings.shopDays)
  const days = shopDays?.days ?? []
  const p = usePush()
  const sync = useSync()
  const householdId = sync.phase === 'ready' ? sync.household?.id : undefined
  const [open, setOpen] = useState(false)
  useEffect(() => {
    void refreshPushStatus()
  }, [])

  const on = p.status === 'on' && p.prefs.shop && days.length > 0
  const toggleDay = (d: number) =>
    updateShopDays({ days: days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort() })

  if (on && !open) {
    return (
      <button className="reminder-line" onClick={() => setOpen(true)}>
        <Icon name="bell" size={18} />
        <span>
          Påmindelse {dayList(days)} kl. {p.prefs.shopTime}
        </span>
        <span className="text-btn small">Ændr</span>
      </button>
    )
  }

  return (
    <div className="panel reminder-panel">
      <div className="field-row">
        <h3>Husk at handle ind</h3>
        {on && (
          <button className="text-btn small" onClick={() => setOpen(false)}>
            Luk
          </button>
        )}
      </div>
      <p className="subtle small">Vælg jeres indkøbsdage, så får telefonen en notifikation med hvor mange varer der er på listen.</p>
      <div className="weekday-row" role="group" aria-label="Indkøbsdage">
        {weekdayOrder.map((d) => (
          <button key={d} className={`chip${days.includes(d) ? ' on' : ''}`} aria-pressed={days.includes(d)} onClick={() => toggleDay(d)}>
            {weekdayLabels[d]}
          </button>
        ))}
      </div>

      {p.status === 'on' ? (
        <>
          <label className="check-row">
            <input type="checkbox" checked={p.prefs.shop} onChange={(e) => void updatePushPrefs({ shop: e.target.checked })} />
            Send en påmindelse på indkøbsdagene
          </label>
          {p.prefs.shop && (
            <div className="field-row">
              <span>Kl.</span>
              <input className="input time" type="time" value={p.prefs.shopTime} onChange={(e) => void updatePushPrefs({ shopTime: e.target.value || '09:00' })} />
            </div>
          )}
          {!days.length && <p className="hint">Vælg mindst én dag ovenfor.</p>}
        </>
      ) : p.status === 'needs-install' ? (
        <p className="hint">På iPhone skal Hapzer ligge på hjemmeskærmen for at kunne sende notifikationer: Del-knappen i Safari → "Føj til hjemmeskærm".</p>
      ) : p.status === 'unsupported' ? (
        <p className="hint">Denne browser kan ikke modtage notifikationer.</p>
      ) : p.status === 'denied' ? (
        <p className="hint">Notifikationer er blokeret. Slå dem til for Hapzer i telefonens indstillinger.</p>
      ) : householdId ? (
        <button
          className="btn primary align-start"
          disabled={p.busy}
          onClick={async () => {
            await updatePushPrefs({ shop: true })
            await enablePush(householdId)
          }}
        >
          <Icon name="bell" size={18} /> Slå påmindelse til
        </button>
      ) : (
        <p className="hint">Påmindelser kræver, at du er logget ind i en fælles husstand.</p>
      )}
      {p.error && <p className="status-msg error-msg">{p.error}</p>}
    </div>
  )
}
