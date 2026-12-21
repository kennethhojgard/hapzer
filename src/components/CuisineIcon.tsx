import { cuisineIcon } from '../lib/cuisineIcons'

/** Flag (land) eller omrids (område) foran et køkkens navn */
export function CuisineIcon({ cuisine }: { cuisine: string }) {
  const icon = cuisineIcon(cuisine)
  if (icon.kind === 'flag') return <img className="cuisine-flag" src={icon.url} alt="" aria-hidden="true" />
  if (icon.kind === 'region')
    return (
      <svg className="cuisine-region" viewBox="0 0 24 24" aria-hidden="true">
        <path d={icon.path} />
      </svg>
    )
  return null
}

/** Køkkenets navn med ikon, til chips */
export function CuisineLabel({ cuisine }: { cuisine: string }) {
  return (
    <>
      <CuisineIcon cuisine={cuisine} />
      {cuisine}
    </>
  )
}
