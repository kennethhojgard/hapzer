import './thermomix.css'

/** Lille mærke på retter der kan laves i Thermomix */
export function ThermomixBadge({ large }: { large?: boolean }) {
  return (
    <span className={`tm-badge${large ? ' large' : ''}`} title="Kan laves i Thermomix">
      TM
    </span>
  )
}

/** Åbner opskriften i Cookidoo (eller på den side opskriften kommer fra) */
export const recipeLinkLabel = (url: string) => (url.includes('cookidoo') ? 'Åbn i Cookidoo' : 'Åbn opskriften')
