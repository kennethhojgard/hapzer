import { useEffect, useState } from 'react'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { formatKr } from '../lib/prices'
import { shortDate, toKey } from '../lib/dates'
import { ReceiptSheet } from './ReceiptSheet'
import { useData } from '../store'
import {
  answerHidden,
  decideWalletPayment,
  isHiddenRaw,
  isNativeApp,
  onWalletChange,
  openAppInfo,
  openWalletSettings,
  paymentFromRaw,
  recentWalletNotifications,
  saveWalletPayment,
  walletEnabled,
  walletHidden,
  walletWaiting,
  type HiddenPayment,
  type WalletRaw,
} from '../lib/walletNative'

/** Køb, der ikke var i en dagligvarebutik: vises i Overblik, til I har svaret */
export function WalletWaiting() {
  const [waiting, setWaiting] = useState(walletWaiting())
  useEffect(() => onWalletChange(() => setWaiting(walletWaiting())), [])
  return (
    <>
      <WalletHidden />
      {isNativeApp() && waiting.length > 0 && (
        <div className="wallet-box wallet-waiting">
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
    </>
  )
}

const clock = (time: number) => new Date(time).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })

/** Køb, hvor telefonen skjulte butik og beløb: I skriver selv, hvad det kostede */
function WalletHidden() {
  const [list, setList] = useState(walletHidden())
  const [writing, setWriting] = useState<HiddenPayment | null>(null)
  useEffect(() => onWalletChange(() => setList(walletHidden())), [])
  if (!isNativeApp() || (list.length === 0 && !writing)) return null
  return (
    <div className="wallet-box wallet-waiting">
      <h4 className="small-heading">Hvad kostede det?</h4>
      <p className="hint">Telefonen skjulte butik og beløb for Hapzer. Var det madindkøb, så skriv beløbet her.</p>
      {list.map((h) => (
        <div key={h.id} className="wallet-row">
          <div className="wallet-row-text">
            <strong>Wallet-køb</strong>
            <span className="hint">
              {shortDate(new Date(h.time))} kl. {clock(h.time)}
            </span>
          </div>
          <div className="wallet-row-btns">
            <button className="btn primary wallet-btn" onClick={() => setWriting(h)}>
              Skriv
            </button>
            <button className="btn secondary wallet-btn" onClick={() => answerHidden(h.id)}>
              Nej
            </button>
          </div>
        </div>
      ))}
      {writing && <ReceiptSheet startManual startDate={toKey(new Date(writing.time))} onSaved={() => answerHidden(writing.id)} onClose={() => setWriting(null)} />}
    </div>
  )
}

/** Indstillinger for budget (kun i Android-appen): adgang til Wallet-notifikationer */
export function WalletSettings() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [showRaw, setShowRaw] = useState(false)

  useEffect(() => {
    const check = () => void walletEnabled().then(setEnabled).catch(() => setEnabled(false))
    check()
    const onVis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  return (
    <div className="panel">
      <h3>Wallet-køb</h3>
      {enabled === null ? null : enabled ? (
        <p className="wallet-on">
          <span className="wallet-badge" aria-hidden="true"><Icon name="budget" /></span> Køb med Google Wallet i dagligvarebutikker gemmes automatisk i Overblik.
        </p>
      ) : (
        <>
          <p className="subtle">Giv Hapzer adgang til notifikationer, så lander beløbet i Overblik, når du betaler med telefonen i Netto, Rema, Føtex og de andre.</p>
          <button className="btn primary full" onClick={() => void openWalletSettings()}>
            Giv adgang til notifikationer
          </button>
          <button className="text-btn small wallet-link" onClick={() => void openAppInfo()}>
            Står der "Begrænset indstilling"? Tryk her, så ⋮ og "Tillad begrænsede indstillinger"
          </button>
        </>
      )}
      {enabled && (
        <button className="text-btn small wallet-link" onClick={() => setShowRaw(true)}>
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
  const receipts = useData((d) => d.receipts)
  useEffect(() => {
    void recentWalletNotifications().then(setList).catch(() => setList([]))
  }, [])
  return (
    <Sheet title="Seneste Wallet-notifikationer" onClose={onClose}>
      <p className="hint">Her står teksten fra de sidste notifikationer fra Google Wallet. Kom et køb ikke med, så læg det i Budget her.</p>
      {list === null ? null : list.length === 0 ? (
        <p className="subtle">Ingen endnu. Betal med telefonen, så dukker den op her.</p>
      ) : (
        <ul className="wallet-raw">
          {list.map((n, i) => {
            const p = paymentFromRaw(n)
            const saved = p && receipts?.some((r) => r.id === `wallet-${p.id}`)
            return (
              <li key={i}>
                <span className="hint">{new Date(n.time).toLocaleString('da-DK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                <span>{n.raw}</span>
                {isHiddenRaw(n) && <span className="hint">Telefonen skjulte teksten for Hapzer.</span>}
                {saved ? (
                  <span className="hint">Ligger i Budget</span>
                ) : (
                  p && (
                    <button className="btn secondary" onClick={() => saveWalletPayment(p)}>
                      Læg i Budget
                    </button>
                  )
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Sheet>
  )
}
