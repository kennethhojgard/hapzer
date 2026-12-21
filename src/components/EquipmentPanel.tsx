import { updateSettings, useData, useRecipes } from '../store'
import { EQUIPMENT, canMake } from '../lib/equipment'
import type { EquipmentId } from '../types'
import './household.css'
import { ThermomixBadge } from './ThermomixBadge'

/** Husstandens køkkenmaskiner og redskaber. Opskrifter der kræver andet, skjules */
export function EquipmentPanel() {
  const equipment = useData((d) => d.settings.equipment)
  const recipes = useRecipes()
  const chosen = equipment ?? []
  const hidden = equipment ? recipes.filter((r) => !canMake(r, equipment)).length : 0

  const toggle = (id: EquipmentId) => {
    const next = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]
    updateSettings({ equipment: next })
  }

  return (
    <div className="panel">
      <h3>Køkkenudstyr</h3>
      <p className="subtle">Vælg hvad I har. Opskrifter der kræver andet udstyr, bliver ikke foreslået og skjules under Opskrifter.</p>
      <div className="equip-grid">
        {EQUIPMENT.map((e) => (
          <button key={e.id} className={`equip-btn${chosen.includes(e.id) ? ' on' : ''}`} onClick={() => toggle(e.id)} aria-pressed={chosen.includes(e.id)}>
            <span className="e" aria-hidden="true">{e.id === 'thermomix' ? <ThermomixBadge /> : e.emoji}</span>
            <span className="equip-label">{e.label}</span>
          </button>
        ))}
      </div>
      {equipment ? (
        <div className="field-row">
          <span className="hint">{hidden ? `${hidden} opskrifter kræver udstyr, I ikke har.` : 'I kan lave alle opskrifterne.'}</span>
          <button className="text-btn" onClick={() => updateSettings({ equipment: EQUIPMENT.map((e) => e.id) })}>
            Vælg alt
          </button>
        </div>
      ) : (
        <p className="hint">Indtil I vælger noget, vises alle opskrifter.</p>
      )}
    </div>
  )
}
