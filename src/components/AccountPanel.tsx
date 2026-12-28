import { askConfirm, showAlert } from './Dialog'
import { displayName, signOut, useSync } from '../sync/sync'

/** Hvem der er logget ind, og Log ud. Ligger nederst i Indstillinger, hvor man leder efter den */
export function AccountPanel() {
  const st = useSync()
  if (st.phase !== 'ready' || !st.session) return null
  const logOut = async () => {
    const message =
      st.sync === 'synced'
        ? 'Vil du logge ud på denne enhed? Madplan og lister fjernes herfra, men ligger på kontoen og kommer igen, når du logger ind.'
        : 'Dine seneste ændringer er ikke gemt i skyen endnu og går tabt, hvis du logger ud nu. Vil du logge ud alligevel?'
    if (await askConfirm(message, { ok: 'Log ud' })) await signOut().catch((e: Error) => showAlert(e.message))
  }
  return (
    <div className="panel">
      <h3>Konto</h3>
      <p className="subtle account-who">
        Logget ind som {displayName(st.session)}
        <br />
        {st.session.user.email}
      </p>
      <button className="btn ghost full" onClick={() => void logOut()}>
        Log ud
      </button>
    </div>
  )
}
