import { useData, updateSettings } from '../store'
import { chains, defaultChains } from '../offers/tjek'
import { useOffers } from '../offers/offers'

/** Vælg hvilke butikkers tilbudsaviser madplanen og indkøbslisten bruger. Gælder hele husstanden. */
export function OffersPanel() {
  const stored = useData((d) => d.settings.offerChains)
  const selected = stored?.length ? stored : defaultChains
  const s = useOffers()

  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((c) => c !== id) : [...selected, id]
    if (next.length) updateSettings({ offerChains: next })
  }

  return (
    <div className="panel">
      <h3>Tilbudsaviser</h3>
      <p className="subtle">
        Vælg de butikker I handler i. Ugens tilbud hentes automatisk, og madplanen foreslår retter med varer på tilbud. Se alle
        tilbud under Søg → Ugens tilbud.
      </p>
      <div className="chip-row">
        {chains.map((c) => (
          <button key={c.id} className={`chip${selected.includes(c.id) ? ' on' : ''}`} onClick={() => toggle(c.id)}>
            {c.name}
          </button>
        ))}
      </div>
      {s.status === 'ready' && <p className="subtle">{s.matched.length} råvarer på tilbud lige nu.</p>}
      {s.status === 'loading' && <p className="subtle">Henter tilbud …</p>}
      {s.status === 'error' && <p className="error">{s.error}</p>}
    </div>
  )
}
