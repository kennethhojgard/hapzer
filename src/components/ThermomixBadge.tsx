import './thermomix.css'
import { useData } from '../store'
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

/** Thermomix-mærket og Cookidoo-links vises kun, når husstanden har valgt Thermomix under Køkkenudstyr */
export const useHasThermomix = () => useData((d) => !!d.settings.equipment?.includes('thermomix'))

/** Linket til opskriften, eller undefined hvis det er Cookidoo og I ikke har en Thermomix */
export const visibleUrl = (url: string | undefined, hasThermomix: boolean) => (url && (hasThermomix || !url.includes('cookidoo')) ? url : undefined)
