import { useEffect, useState } from 'react'
import { PersonFields } from '../components/PeoplePanel'
import { loadFriendProfile, saveFriendProfile, type FriendPrefs } from '../sync/friends'
import type { Person } from '../types'
import '../components/household.css'

/** Vennens egen side fra linket: ingen login, kun deres egne præferencer */
export function FriendPage({ token }: { token: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'saved'>('loading')
  const [household, setHousehold] = useState('')
  const [p, setP] = useState<Person>({ id: token, name: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void loadFriendProfile(token).then((r) => {
      if (!r) return setState('missing')
      setHousehold(r.household)
      setP({ id: token, ...r.prefs })
      setState('ready')
    })
  }, [token])

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const prefs: FriendPrefs = { name: p.name.trim(), birthDate: p.birthDate, sex: p.sex, activity: p.activity, allergens: p.allergens, dislikes: p.dislikes }
      await saveFriendProfile(token, prefs)
      setState('saved')
    } catch {
      setError('Det kunne ikke gemmes. Prøv igen om lidt.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth friend-page">
      <div className="panel">
        {state === 'loading' && <p className="subtle">Henter…</p>}
        {state === 'missing' && (
          <>
            <h2>Linket virker ikke</h2>
            <p className="subtle">Bed om et nyt link fra dem, der sendte det.</p>
          </>
        )}
        {state === 'saved' && (
          <>
            <h2>Tak, {p.name}!</h2>
            <p className="subtle">{household} kan nu se dine præferencer. Du kan altid åbne linket igen og rette dem.</p>
            <button className="btn secondary full" onClick={() => setState('ready')}>
              Ret igen
            </button>
          </>
        )}
        {state === 'ready' && (
          <div className="form">
            <h2>Dine præferencer</h2>
            <p className="subtle">
              {household} bruger Hapzer til madplanen. Skriv dine allergier og det, du ikke kan lide, så laver de mad, du kan spise. Kun {household} kan se det.
            </p>
            <PersonFields p={p} set={(patch) => setP((x) => ({ ...x, ...patch }))} isNew={false} friend />
            {error && <p className="error">{error}</p>}
            <button className="btn primary full" disabled={busy || !p.name.trim()} onClick={() => void save()}>
              Gem
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
