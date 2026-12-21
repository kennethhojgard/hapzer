import { useState } from 'react'
import { ingredientEmoji, ingredientIcon } from '../lib/ingredientIcons'
import './household.css'

/** Ikon for en ingrediens: husstandens eget tegnede ikon, ellers en emoji */
export function IngredientIcon({ name, size }: { name: string; size?: 'small' | 'large' }) {
  const src = ingredientIcon(name)
  const [failed, setFailed] = useState(false)
  return (
    <span className={`ing-icon${size ? ` ${size}` : ''}`} aria-hidden="true">
      {src && !failed ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} /> : ingredientEmoji(name)}
    </span>
  )
}
