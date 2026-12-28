import { useEffect, useState } from 'react'
import { isNativeApp } from '../lib/walletNative'
import { goToNewHome, NEW_HOME } from '../move'
import { disablePush } from '../push/push'
import { useSync } from '../sync/sync'

const APK = 'https://github.com/kennethhojgard/hapzer/releases/download/android-app/hapzer.apk'

/** Vises på den gamle adresse, når Hapzer er flyttet til app.hapzer.dk */
export function Moved({ onStay }: { onStay: () => void }) {
  const { phase, localOnly, sync } = useSync()
  const [busy, setBusy] = useState(false)
  const signedOut = !localOnly && phase === 'signed-out' && !isNativeApp()
  // Uden login og uden data her er der intet at tage med
  useEffect(() => {
    if (signedOut) location.replace(NEW_HOME)
  }, [signedOut])
  if (signedOut || (phase === 'starting' && !localOnly)) return <main className="auth" aria-busy="true" />

  // Ændringer, der ikke er sendt endnu, ville blive på den gamle adresse
  const waiting = !localOnly && phase === 'ready' && sync !== 'synced'
  return (
    <main className="auth">
      <div className="auth-brand">
        <h1>Hapzer er flyttet</h1>
        <p>{localOnly ? 'Madplan og lister på denne enhed følger med.' : 'Jeres madplan og lister ligger på kontoen og følger med. Du skal logge ind én gang.'}</p>
      </div>
      <div className="auth-card">
        {isNativeApp() ? (
          <>
            <p>Hent den nye app, og installer den oven i den gamle.</p>
            {waiting ? <p className="subtle">Gemmer de sidste ændringer først. Tjek internettet, hvis det tager lang tid.</p> : <a className="btn primary full" href={APK}>Hent den nye app</a>}
          </>
        ) : (
          <>
            <p>
              Den nye adresse er <b>app.hapzer.dk</b>. Har du Hapzer på hjemmeskærmen, så læg den nye derop og fjern den gamle. Notifikationer slår du til igen under Profil.
            </p>
            {waiting && <p className="subtle">Gemmer de sidste ændringer først. Tjek internettet, hvis det tager lang tid.</p>}
            <button
              className="btn primary full"
              disabled={busy || waiting}
              onClick={() => {
                setBusy(true)
                // Ellers kommer hver påmindelse to gange
                void disablePush().finally(goToNewHome)
              }}
            >
              {busy ? 'Et øjeblik …' : 'Åbn app.hapzer.dk'}
            </button>
          </>
        )}
      </div>
      <button className="text-btn center" onClick={onStay}>
        Brug den gamle lidt endnu
      </button>
    </main>
  )
}
