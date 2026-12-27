import { useEffect, useState } from 'react'
import { Sheet } from './Sheet'
import { formatKr } from '../lib/prices'
import { shortDate } from '../lib/dates'
import {
  decideWalletPayment,
  isNativeApp,
  onWalletChange,
  openAppInfo,
  openWalletSettings,
  recentWalletNotifications,
  syncWalletPayments,
  walletEnabled,
  walletWaiting,
  type WalletRaw,
} from '../lib/walletNative'

/** Kun i Android-appen: automatisk logning af køb betalt med Google Wallet */
export function WalletCard() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [waiting, setWaiting] = useState(walletWaiting())
  const [showRaw, setShowRaw] = useState(false)

  useEffect(() => {
    if (!isNativeApp()) return
    const check = () => void walletEnabled().then(setEnabled).catch(() => setEnabled(false))
    check()
    const onVis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVis)
    const off = onWalletChange(() => setWaiting(walletWaiting()))
    void syncWalletPayments().catch(() => {})
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      off()
    }
  }, [])

  if (!isNativeApp() || enabled === null) return null

  return (
    <div className="wallet-box">
      {enabled ? (
        <p className="wallet-on">
          <span className="wallet-dot" /> Køb med Google Wallet i dagligvarebutikker gemmes automatisk.
        </p>
      ) : (
        <>
          <strong>Gem Wallet-køb automatisk</strong>
          <p className="hint">Giv Hapzer adgang til notifikationer, så lander beløbet her, når du betaler med telefonen i Netto, Rema, Føtex og de andre.</p>
          <button className="btn primary full" onClick={() => void openWalletSettings()}>
            Giv adgang til notifikationer
          </button>
          <button className="text-btn small" onClick={() => void openAppInfo()}>
            Står der "Begrænset indstilling"? Tryk her, så ⋮ og "Tillad begrænsede indstillinger"
          </button>
        </>
      )}

      {waiting.length > 0 && (
        <div className="wallet-waiting">
          <h4 className="small-heading">Var det madindkøb?</h4>
          {waiting.map((p) => (
            <div key={p.id} className="wallet-row">
              <div className="wallet-row-text">
                <strong>{p.merchant || 'Ukendt butik'}</strong>
                <span className="hint">
                  {formatKr(p.amount)} · {shortDate(new Date(p.time))}
                </span>
              </div>
              <div className="wallet-row-btns">
                <button className="btn primary wallet-btn" onClick={() => void decideWalletPayment(p, true)}>
                  Ja
                </button>
                <button className="btn secondary wallet-btn" onClick={() => void decideWalletPayment(p, false)}>
                  Nej
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {enabled && (
        <button className="text-btn small" onClick={() => setShowRaw(true)}>
          Se de seneste Wallet-notifikationer
        </button>
      )}
      {showRaw && <RawSheet onClose={() => setShowRaw(false)} />}
    </div>
  )
}

/** Hvad Hapzer har set fra Wallet: bruges til at rette genkendelsen, hvis et beløb ikke kommer med */
function RawSheet({ onClose }: { onClose: () => void }) {
  const [list, setList] = useState<WalletRaw[] | null>(null)
  useEffect(() => {
    void recentWalletNotifications().then(setList).catch(() => setList([]))
  }, [])
  return (
    <Sheet title="Seneste Wallet-notifikationer" onClose={onClose}>
      <p className="hint">Her står teksten fra de sidste notifikationer fra Google Wallet. Kom et køb ikke med, så send et skærmbillede af listen.</p>
      {list === null ? null : list.length === 0 ? (
        <p className="subtle">Ingen endnu. Betal med telefonen, så dukker den op her.</p>
      ) : (
        <ul className="wallet-raw">
          {list.map((n, i) => (
            <li key={i}>
              <span className="hint">{new Date(n.time).toLocaleString('da-DK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
              <span>{n.raw}</span>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
