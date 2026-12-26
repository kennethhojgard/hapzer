import { chainName } from '../offers/chains'
import './household.css'

/** Vores egne neutrale butiksmærker: forbogstaver på en farvet cirkel (ikke kædernes logoer) */
const MARKS: Record<string, [string, string]> = {
  netto: ['N', '#c9a227'],
  rema1000: ['R', '#2f5fa7'],
  'rema1000-online': ['R', '#2f5fa7'],
  lidl: ['L', '#2a6fb5'],
  foetex: ['F', '#1f3f7a'],
  bilka: ['B', '#3a7bd5'],
  bilkatogo: ['B', '#3a7bd5'],
  '365discount': ['365', '#2b2b2b'],
  loevbjerg: ['Lø', '#b3261e'],
  meny: ['M', '#b3261e'],
  superbrugsen: ['SB', '#c0392b'],
  kvickly: ['K', '#c0392b'],
  brugsen: ['DB', '#c0392b'],
  spar: ['S', '#2e7d32'],
  'abc-lavpris': ['A', '#e67e22'],
  'min-koebmand': ['MK', '#6d4c41'],
  nemlig: ['Ne', '#e0612f'],
}

export function StoreBadge({ id, size }: { id?: string; size?: 'large' }) {
  if (!id) return null
  const name = chainName(id)
  const [mark, color] = MARKS[id] ?? [name.slice(0, 1).toUpperCase(), '#5b6b5e']
  return (
    <span className={`store-badge${size ? ` ${size}` : ''}${mark.length > 2 ? ' tight' : ''}`} style={{ background: color }} aria-hidden="true">
      {mark}
    </span>
  )
}
