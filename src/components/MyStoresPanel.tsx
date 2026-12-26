import { updateSettings, useData } from '../store'
import { chains, onlineShops } from '../offers/chains'
import { StoreBadge } from './StoreBadge'

/** Mine butikker under Indkøb → indstillinger: kæder I handler i, i butik og online */
export function MyStoresPanel() {
  const stores = useData((d) => d.settings.stores) ?? {}
  const physical = stores.physical ?? []
  const online = stores.online ?? []
  const toggle = (kind: 'physical' | 'online', id: string) => {
    const list = kind === 'physical' ? physical : online
    updateSettings({ stores: { ...stores, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } })
  }
  const row = (kind: 'physical' | 'online', list: { id: string; name: string }[], on: string[], label: string) => (
    <div className="store-chips" role="group" aria-label={label}>
      {list.map((c) => (
        <button key={c.id} className={`chip${on.includes(c.id) ? ' on' : ''}`} aria-pressed={on.includes(c.id)} onClick={() => toggle(kind, c.id)}>
          <StoreBadge id={c.id} />
          {c.name}
        </button>
      ))}
    </div>
  )
  return (
    <div className="panel">
      <h3>Mine butikker</h3>
      <p className="subtle">Vælg de butikker, I typisk handler i. Så viser appen tilbud og madspild fra dem.</p>
      <p className="filter-label">I butik</p>
      {row('physical', chains, physical, 'Butikker I handler i')}
      <p className="filter-label">Online</p>
      {row('online', onlineShops, online, 'Nethandler I bruger')}
    </div>
  )
}
