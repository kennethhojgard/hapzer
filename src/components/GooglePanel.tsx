import { TimeField } from './Pickers'
import { useState } from 'react'
import { askConfirm } from './Dialog'
import { BirthdayList } from './BirthdayList'
import {
  enableServerSync,
  connectGoogle,
  disconnectGoogle,
  getGoogle,
  googleConfigured,
  listCalendars,
  updateGoogleSettings,
  useGoogle,
  type CalendarListItem,
} from '../google/calendar'

export function GooglePanel() {
  const g = useGoogle()
  const s = g.settings
  const [cals, setCals] = useState<CalendarListItem[] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const loadCals = async () => {
    setMsg(null)
    try {
      setCals(await listCalendars())
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  const connect = async () => {
    try {
      await connectGoogle()
      // I Android-appen fortsætter login i browseren, og forbindelsen kommer, når man vender tilbage
      if (getGoogle().settings.connected) await loadCals()
      else setMsg('Log ind hos Google i browseren, og kom så tilbage til appen.')
    } catch {
      /* fejlen vises fra g.error */
    }
  }

  if (!googleConfigured) {
    return (
      <div className="panel">
        <h3>Google Kalender</h3>
        <p className="subtle">Forbindelsen til Google er ikke sat op endnu. Den kommer, når appen har fået et Google Client ID.</p>
      </div>
    )
  }

  if (!s.connected) {
    return (
      <div className="panel">
        <h3>Google Kalender</h3>
        <p className="subtle">
          Læg madplanen i din kalender, få en påmindelse om at tage kød op af fryseren, og se hvilke aftener der er travle.
        </p>
        {g.error && <p className="status-msg error-msg">{g.error}</p>}
        {msg && !g.error && <p className="status-msg">{msg}</p>}
        <button className="btn primary" onClick={connect}>
          Forbind Google Kalender
        </button>
      </div>
    )
  }

  const writable = cals?.filter((c) => c.accessRole === 'owner' || c.accessRole === 'writer')
  return (
    <div className="panel">
      <div className="field-row">
        <h3>Google Kalender</h3>
        <span className="status-pill synced">Forbundet</span>
      </div>

      {cals ? (
        <>
          <label>
            Madplanen skrives i
            <select
              className="input"
              value={s.calendarId}
              onChange={(e) => {
                const c = cals.find((x) => x.id === e.target.value)
                updateGoogleSettings({ calendarId: e.target.value, calendarName: c?.summary ?? '' })
              }}
            >
              {writable?.map((c) => (
                <option key={c.id} value={c.primary ? 'primary' : c.id}>
                  {c.summary}
                  {c.primary ? ' (min kalender)' : ''}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="check-list">
            <legend>Find travle aftener i</legend>
            {cals.map((c) => {
              const id = c.primary ? 'primary' : c.id
              const on = s.busyCalendarIds.includes(id)
              return (
                <label key={c.id} className="check-row">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() =>
                      updateGoogleSettings({
                        busyCalendarIds: on ? s.busyCalendarIds.filter((x) => x !== id) : [...s.busyCalendarIds, id],
                      })
                    }
                  />
                  <span className="cal-dot" style={{ background: c.backgroundColor }} />
                  {c.summary}
                </label>
              )
            })}
          </fieldset>
        </>
      ) : (
        <div className="field-row">
          <span>
            Skriver i <strong>{s.calendarName || 'min kalender'}</strong>
          </span>
          <button className="text-btn" onClick={loadCals}>
            Skift kalender
          </button>
        </div>
      )}

      <div className="field-row">
        <span>Aftensmad kl.</span>
        <TimeField value={s.dinnerTime} onChange={(v) => updateGoogleSettings({ dinnerTime: v || '17:30' })} />
      </div>
      <label className="check-row">
        <input type="checkbox" checked={s.autoSync} onChange={(e) => updateGoogleSettings({ autoSync: e.target.checked })} />
        Opdatér kalenderen automatisk, når madplanen ændres
      </label>
      {s.server ? (
        <p className="hint">Appen holder selv forbindelsen til Google. Kalenderen læses, når appen åbnes, og hvert kvarter.</p>
      ) : (
        <div className="field-stack">
          <p className="hint">Lige nu skal du logge ind med Google hver time. Slå det til, så holder appen selv forbindelsen.</p>
          <button
            className="btn secondary align-start"
            onClick={() => void enableServerSync().then((ok) => setMsg(ok ? '' : 'Det lykkedes ikke. Er du logget ind i husstanden, og er opsætningen i Supabase lavet?'))}
          >
            Hold kalenderen opdateret automatisk
          </button>
        </div>
      )}

      <BirthdayList />

      {(msg || g.error) && <p className="status-msg error-msg">{msg || g.error}</p>}
      {s.lastSync && <p className="subtle">Sidst opdateret {new Date(s.lastSync).toLocaleString('da-DK', { dateStyle: 'short', timeStyle: 'short' })}.</p>}
      <p className="hint">Indstillingerne gælder kun dig. Den anden i husstanden kan forbinde sin egen kalender.</p>
      <button className="btn ghost danger align-start" onClick={() => void askConfirm('Afbryd forbindelsen til Google Kalender? Begivenheder, der allerede er lagt i kalenderen, bliver liggende.').then((ok): unknown => ok && disconnectGoogle())}>
        Afbryd forbindelse
      </button>
    </div>
  )
}

/** Påmindelsen i Google Kalender om at tage kød op. Står i notifikationscentret sammen med telefonens egne */
export function CalendarThaw() {
  const s = useGoogle().settings
  if (!s.connected) return null
  return (
    <div className="panel">
      <h3>Påmindelser i Google Kalender</h3>
      <label className="check-row">
        <input type="checkbox" checked={s.thawEvent} onChange={(e) => updateGoogleSettings({ thawEvent: e.target.checked })} />
        Tag kød og fisk op af fryseren (aftenen før)
      </label>
      {s.thawEvent && (
        <div className="field-row">
          <span>Kl.</span>
          <TimeField value={s.thawTime} onChange={(v) => updateGoogleSettings({ thawTime: v || '20:00' })} />
        </div>
      )}
    </div>
  )
}
