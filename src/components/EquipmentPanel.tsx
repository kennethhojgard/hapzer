import { updateSettings, useData, useRecipes } from '../store'
import { EQUIPMENT, canMake } from '../lib/equipment'
import type { EquipmentId } from '../types'
import './household.css'

/** Korte navne til de små felter, så teksten ikke deles midt i ord */
const SHORT: Partial<Record<EquipmentId, string>> = { blender: 'Blender', 'gryde-stoebejern': 'Støbe\u00adjern', foodprocessor: 'Food\u00adprocessor', thermomix: 'Thermo\u00admix', vaffeljern: 'Vaffel\u00adjern' }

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
      <p className="subtle">Vælg det, I har. Retter, der kræver andet, foreslås ikke.</p>
      <div className="equip-grid">
        {EQUIPMENT.map((e) => (
          <button key={e.id} className={`equip-btn${chosen.includes(e.id) ? ' on' : ''}`} onClick={() => toggle(e.id)} aria-pressed={chosen.includes(e.id)}>
            <img className="equip-img" src={`${import.meta.env.BASE_URL}equipment/${e.id}.webp`} alt="" loading="lazy" />
            <span className="equip-label" title={e.label}>{SHORT[e.id] ?? e.label}</span>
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
