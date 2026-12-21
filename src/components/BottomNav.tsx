import { Icon } from './Icon'

export type Tab = 'kalender' | 'opskrifter' | 'indkob' | 'budget' | 'profil'

const tabs: { id: Tab; label: string }[] = [
  { id: 'kalender', label: 'Kalender' },
  { id: 'opskrifter', label: 'Opskrifter' },
  { id: 'indkob', label: 'Indkøb' },
  { id: 'budget', label: 'Budget' },
  { id: 'profil', label: 'Profil' },
]

export function BottomNav({ active, onChange, badge }: { active: Tab; onChange: (t: Tab) => void; badge?: number }) {
  return (
    <nav className="bottom-nav" aria-label="Hovedmenu">
      {tabs.map((t) => (
        <button
          key={t.id}
          className={`nav-item${active === t.id ? ' active' : ''}`}
          onClick={() => onChange(t.id)}
          aria-current={active === t.id ? 'page' : undefined}
        >
          <span className="nav-icon">
            <Icon name={t.id} />
            {t.id === 'indkob' && badge ? <span className="nav-badge">{badge}</span> : null}
          </span>
          <span className="nav-label">{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
