import { useState } from 'react'
import { ingredientEmoji, ingredientIcon } from '../lib/ingredientIcons'
import './household.css'

/** Ikon for en ingrediens: husstandens eget tegnede ikon, ellers en emoji */
export function IngredientIcon({ name, size, icon }: { name: string; size?: 'small' | 'large'; icon?: string | null }) {
  const src = icon === undefined ? ingredientIcon(name) : icon ?? undefined
  const [failed, setFailed] = useState(false)
  return (
    <span className={`ing-icon${size ? ` ${size}` : ''}`} aria-hidden="true">
      {src && !failed ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} /> : icon === null ? null : ingredientEmoji(name)}
    </span>
  )
}
