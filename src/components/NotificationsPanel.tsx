import { TimeField } from './Pickers'
import { useEffect } from 'react'
import { useSync } from '../sync/sync'
import { isNativeApp, openAppInfo } from '../lib/walletNative'
import { disablePush, enablePush, refreshPushStatus, testPush, updatePushPrefs, usePush } from '../push/push'

export function NotificationsPanel() {
  const sync = useSync()
  const p = usePush()
  useEffect(() => {
    void refreshPushStatus()
    // Tilbage fra telefonens indstillinger: tjek igen, om der er givet lov
    const again = () => {
      if (document.visibilityState === 'visible') void refreshPushStatus()
    }
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [])

  const householdId = sync.phase === 'ready' ? sync.household?.id : undefined

  return (
    <div className="panel">
      <div className="field-row">
        <h3>Notifikationer</h3>
        {p.status === 'on' && <span className="status-pill synced">Til</span>}
      </div>

      {p.status === 'needs-install' && (
        <p className="subtle">
          På iPhone skal Hapzer ligge på hjemmeskærmen for at kunne sende notifikationer. Tryk på Del-knappen i Safari, vælg
          "Føj til hjemmeskærm", og åbn appen derfra.
        </p>
      )}
      {p.status === 'unsupported' && (
        <p className="subtle">
          {isNativeApp()
            ? 'Påmindelser kræver den nyeste udgave af Hapzer-appen.'
            : 'Denne browser kan ikke modtage notifikationer.'}
        </p>
      )}
      {p.status === 'denied' && (
        <p className="subtle">Notifikationer er blokeret. Slå dem til for Hapzer i telefonens indstillinger og prøv igen.</p>
      )}
      {p.status === 'denied' && isNativeApp() && (
        <button className="btn secondary align-start" onClick={() => void openAppInfo()}>
          Åbn telefonens indstillinger
        </button>
      )}

      {(p.status === 'off' || p.status === 'denied') &&
        (householdId ? (
          <>
            <p className="subtle">Få besked om at tage kød op af fryseren, og om hvad der er til aftensmad.</p>
            <button className="btn primary align-start" disabled={p.busy} onClick={() => enablePush(householdId)}>
              Slå notifikationer til
            </button>
          </>
        ) : (
          <p className="subtle">Notifikationer kræver, at du er logget ind i en fælles husstand.</p>
        ))}

      {(p.status === 'on' || p.status === 'off') && householdId && (
        <>
          <label className="check-row">
            <input type="checkbox" checked={p.prefs.thaw} onChange={(e) => void updatePushPrefs({ thaw: e.target.checked })} />
            Tag op af fryseren (aftenen før)
          </label>
          {p.prefs.thaw && (
            <div className="field-row">
              <span>Kl.</span>
              <TimeField value={p.prefs.thawTime} onChange={(v) => void updatePushPrefs({ thawTime: v || '20:00' })} />
            </div>
          )}
          <label className="check-row">
            <input type="checkbox" checked={p.prefs.week} onChange={(e) => void updatePushPrefs({ week: e.target.checked })} />
            Søndagsoverblik over næste uge
          </label>
          {p.prefs.week && (
            <div className="field-row">
              <span>Søndag kl.</span>
              <TimeField value={p.prefs.weekTime} onChange={(v) => void updatePushPrefs({ weekTime: v || '17:00' })} />
            </div>
          )}
          <label className="check-row">
            <input type="checkbox" checked={p.prefs.dinner} onChange={(e) => void updatePushPrefs({ dinner: e.target.checked })} />
            Dagens aftensmad
          </label>
          {p.prefs.dinner && (
            <div className="field-row">
              <span>Kl.</span>
              <TimeField value={p.prefs.dinnerTime} onChange={(v) => void updatePushPrefs({ dinnerTime: v || '16:00' })} />
            </div>
          )}
        </>
      )}

      {p.error && <p className="status-msg error-msg">{p.error}</p>}

      {p.status === 'on' && (
        <div className="action-row">
          <button className="btn secondary" disabled={p.busy} onClick={() => void testPush()}>
            Send en prøve
          </button>
          <button className="btn ghost" disabled={p.busy} onClick={() => void disablePush()}>
            Slå fra
          </button>
        </div>
      )}
    </div>
  )
}
