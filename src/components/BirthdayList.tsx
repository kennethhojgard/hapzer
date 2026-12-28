import { removeCalendarBirthday, useData } from '../store'
import { FlagIcon } from './BirthdayFlag'
import { cleanName, notAName } from '../lib/birthdays'

const months = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.']

/** Fødselsdage fundet i kalenderen, så man kan fjerne en der er læst forkert */
export function BirthdayList() {
  const all = useData((d) => d.settings.birthdays)
  const rows = Object.entries(all ?? {})
    .flatMap(([md, names]) => names.filter((n) => !notAName(n)).map((name) => ({ md, name })))
    .sort((a, b) => a.md.localeCompare(b.md))
  if (!rows.length) return null
  return (
    <details className="birthday-list">
      <summary>
        <FlagIcon /> {rows.length} {rows.length === 1 ? 'fødselsdag' : 'fødselsdage'} fra kalenderen
      </summary>
      <p className="hint">Vises som et flag i madplanen for hele husstanden. Fjern en, hvis navnet er læst forkert.</p>
      <ul>
        {rows.map(({ md, name }) => (
          <li key={md + name}>
            <span>
              {Number(md.slice(3))}. {months[Number(md.slice(0, 2)) - 1]} · {cleanName(name)}
            </span>
            <button className="text-btn small" onClick={() => removeCalendarBirthday(md, name)}>
              Fjern
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
