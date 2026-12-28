import { useEffect, useState } from 'react'
import { isNativeApp } from '../lib/walletNative'
import { refreshPushStatus, usePush } from '../push/push'
import { CalendarThaw } from './GooglePanel'
import { HapsMessages, useHaps } from './Haps'
import { Icon } from './Icon'
import { NotificationsPanel } from './NotificationsPanel'
import { Sheet } from './Sheet'
import { WalletSettings } from './WalletCard'

/** Klokken ved siden af indstillingerne på Profil. Tallet er det samme som på Haps */
export function BellButton({ onClick }: { onClick: () => void }) {
  const count = useHaps()?.count ?? 0
  return (
    <button className="banner-btn primary bell-btn" onClick={onClick} aria-label={count ? `Notifikationer. ${count} nye beskeder` : 'Notifikationer'}>
      <Icon name="bell" />
      {count > 0 && <span className="nav-badge haps-count">{count}</span>}
    </button>
  )
}

/** Notifikationscentret (Kenneth 28/12): nye beskeder øverst og alle påmindelser under dem, i stedet for spredt i appen */
export function NotificationsSheet({ onClose }: { onClose: () => void }) {
  const haps = useHaps()
  // Mærket "Ny" bliver stående, mens man kigger, selv om beskederne nu er set
  const [fresh] = useState(() => haps?.messages.filter((m) => !haps.seen.includes(m.id)).map((m) => m.id) ?? [])
  useEffect(() => {
    haps?.markSeen()
    // Kun når arket åbnes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <Sheet title="Notifikationer" onClose={onClose}>
      {haps?.messages.length ? (
        <HapsMessages
          messages={haps.messages}
          fresh={fresh}
          onGo={(hash) => {
            onClose()
            haps.go(hash)
          }}
        />
      ) : (
        <p className="subtle">Der er ingen nye beskeder.</p>
      )}
      <NotificationsPanel />
      <CalendarThaw />
      {isNativeApp() && <WalletSettings />}
    </Sheet>
  )
}

/** Henviser til notifikationscentret fra de steder, hvor påmindelserne stod før */
export function NotificationsLink({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const on = usePush().status === 'on'
  useEffect(() => {
    void refreshPushStatus()
  }, [])
  return (
    <>
      <button className="next-week-card" onClick={() => setOpen(true)}>
        <span className="next-week-icon" aria-hidden="true">
          <Icon name="bell" size={22} />
        </span>
        <span className="next-week-text">
          <strong>Notifikationer</strong>
          <span>{on ? text : 'Slået fra på denne telefon'}</span>
        </span>
        <Icon name="chevronRight" size={18} />
      </button>
      {open && <NotificationsSheet onClose={() => setOpen(false)} />}
    </>
  )
}
