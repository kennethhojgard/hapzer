import { TimeField, DateField } from './Pickers'
import { useEffect, useState } from 'react'
import { updateShopDays, useData } from '../store'
import { coverLabel, dayLabel, nextTrip, sameEveningOf, tripTitle, upcomingRegularDays, weekdayLabels, weekdayOrder } from '../lib/shopDays'
import { toKey } from '../lib/dates'
import { enablePush, refreshPushStatus, updatePushPrefs, usePush } from '../push/push'
import { useSync } from '../sync/sync'
import { isNativeApp } from '../lib/walletNative'
import { Icon } from './Icon'
import type { ShopDays } from '../types'
import './shopping-extras.css'

const empty: ShopDays = { days: [], mode: 'butik' }

/** Faste indkøbsdage under Indkøb → indstillinger: ugedage, butik/online, undtagelser og påmindelse */
export function ShopDaysPanel() {
  const s = useData((d) => d.settings.shopDays) ?? empty
  const push = usePush()
  const sync = useSync()
  const householdId = sync.phase === 'ready' ? sync.household?.id : undefined
  useEffect(() => {
    void refreshPushStatus()
  }, [])
  const [extra, setExtra] = useState('')
  const today = toKey(new Date())
  const trip = nextTrip(s)
  const same = sameEveningOf(s)
  const skip = s.skip ?? []
  const extras = (s.extra ?? []).filter((k) => k >= today).sort()

  const toggleDay = (d: number) =>
    updateShopDays({ days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort() })
  const toggleSkip = (k: string) => updateShopDays({ skip: skip.includes(k) ? skip.filter((x) => x !== k) : [...skip, k] })

  return (
    <div className="panel">
      <h3>Faste indkøbsdage</h3>
      <p className="subtle">Indkøbslisten laves til aftenerne frem til næste indkøb, og I kan få en påmindelse.</p>

      <div className="weekday-row" role="group" aria-label="Ugedage">
        {weekdayOrder.map((d) => (
          <button key={d} className={`chip${s.days.includes(d) ? ' on' : ''}`} aria-pressed={s.days.includes(d)} onClick={() => toggleDay(d)}>
            {weekdayLabels[d]}
          </button>
        ))}
      </div>

      <div className="seg" role="group" aria-label="Hvordan handler I">
        <button className={s.mode === 'butik' ? 'on' : ''} onClick={() => updateShopDays({ mode: 'butik', sameEvening: undefined })}>
          I butik
        </button>
        <button className={s.mode === 'online' ? 'on' : ''} onClick={() => updateShopDays({ mode: 'online', sameEvening: undefined })}>
          Online
        </button>
      </div>

      <label className="check-row">
        <input type="checkbox" checked={same} onChange={(e) => updateShopDays({ sameEvening: e.target.checked })} />
        Varerne er hjemme til aftensmaden samme dag
      </label>
      <p className="subtle small">
        {same
          ? 'En indkøbsdag dækker fra samme aften og frem til dagen før næste indkøb.'
          : 'En indkøbsdag dækker fra dagen efter og til og med næste indkøbsdag, for leveringen kommer for sent til aftensmaden.'}
      </p>

      {trip && (
        <div className="trip-card">
          <strong>{tripTitle(trip)}</strong>
          {coverLabel(trip)}
        </div>
      )}

      {(s.days.length > 0 || extras.length > 0) && (
        <>
          <h4 className="small-heading">De næste indkøbsdage</h4>
          <ul className="upcoming-days">
            {[...new Set([...upcomingRegularDays(s, new Date(), 4), ...extras])].sort().map((k) => {
              const isExtra = extras.includes(k)
              const skipped = !isExtra && skip.includes(k)
              return (
                <li key={k} className={skipped ? 'skipped' : ''}>
                  <span>
                    {dayLabel(k)}
                    {isExtra && ' (ekstra)'}
                  </span>
                  {isExtra ? (
                    <button className="text-btn" onClick={() => updateShopDays({ extra: extras.filter((x) => x !== k) })}>
                      Fjern
                    </button>
                  ) : (
                    <button className="text-btn" onClick={() => toggleSkip(k)}>
                      {skipped ? 'Handl alligevel' : 'Spring over'}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      <h4 className="small-heading">Ekstra indkøbsdag</h4>
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault()
          if (!extra || extra < today) return
          updateShopDays({ extra: [...new Set([...extras, extra])], skip: skip.filter((x) => x !== extra) })
          setExtra('')
        }}
      >
        <DateField min={today} value={extra} onChange={(v) => setExtra(v)} label="Ekstra indkøbsdag" />
        <button className="btn secondary" disabled={!extra}>
          Tilføj
        </button>
      </form>

      {push.status === 'on' ? (
        <>
          <label className="check-row">
            <input type="checkbox" checked={push.prefs.shop} onChange={(e) => void updatePushPrefs({ shop: e.target.checked })} />
            Påmind mig på indkøbsdage
          </label>
          {push.prefs.shop && (
            <div className="field-row">
              <span>Kl.</span>
              <TimeField value={push.prefs.shopTime} onChange={(v) => void updatePushPrefs({ shopTime: v || '09:00' })} />
            </div>
          )}
        </>
      ) : push.status === 'needs-install' ? (
        <p className="hint">På iPhone skal Hapzer ligge på hjemmeskærmen for at kunne sende påmindelser: Del-knappen i Safari → "Føj til hjemmeskærm".</p>
      ) : push.status === 'unsupported' ? (
        <p className="hint">{isNativeApp() ? 'Påmindelser kræver den nyeste udgave af Hapzer-appen.' : 'Denne browser kan ikke sende påmindelser.'}</p>
      ) : push.status === 'denied' ? (
        <p className="hint">Notifikationer er blokeret. Slå dem til for Hapzer i telefonens indstillinger.</p>
      ) : householdId ? (
        <button
          className="btn primary align-start"
          disabled={push.busy}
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
      {push.error && <p className="status-msg error-msg">{push.error}</p>}
    </div>
  )
}
