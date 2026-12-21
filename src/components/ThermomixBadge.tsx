import './thermomix.css'
import logo from '../assets/thermomix-logo.png'

/** Rundt Thermomix-mærke på retter der kan laves i Thermomix */
export function ThermomixBadge({ large }: { large?: boolean }) {
  return (
    <span className={`tm-badge${large ? ' large' : ''}`} title="Kan laves i Thermomix" role="img" aria-label="Thermomix">
      <img src={logo} alt="" />
    </span>
  )
}

/** Åbner opskriften i Cookidoo (eller på den side opskriften kommer fra) */
export const recipeLinkLabel = (url: string) => (url.includes('cookidoo') ? 'Åbn i Cookidoo' : 'Åbn opskriften')
