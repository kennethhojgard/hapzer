import type { Person } from '../types'

/** Relationer man kan vælge for venner og familie. Altid set fra en eller flere i husstanden */
export const RELATIONS: { group: string; items: string[] }[] = [
  {
    group: 'Familie',
    items: [
      'mor',
      'far',
      'søster',
      'bror',
      'datter',
      'søn',
      'mormor',
      'morfar',
      'farmor',
      'farfar',
      'bedstemor',
      'bedstefar',
      'oldemor',
      'oldefar',
      'moster',
      'faster',
      'morbror',
      'farbror',
      'tante',
      'onkel',
      'kusine',
      'fætter',
      'niece',
      'nevø',
      'svigermor',
      'svigerfar',
      'svigerinde',
      'svoger',
      'kæreste',
    ],
  },
  { group: 'Andre', items: ['ven', 'veninde', 'nabo', 'kollega', 'dagplejer', 'barnepige', 'anden'] },
]

/** Kenneth → Kenneths, Elias → Elias' */
const genitive = (name: string) => (/[sxz]$/i.test(name) ? `${name}'` : `${name}s`)

/** "Kenneths mor", "William og Elliots mormor" eller bare "Nabo" */
export const relationLabel = (p: Person, household: Person[] | undefined): string => {
  const r = p.relation
  if (!r?.type || r.type === 'anden') return ''
  const names = (r.of ?? []).map((id) => household?.find((h) => h.id === id)?.name).filter((n): n is string => !!n)
  if (!names.length) return r.type.charAt(0).toUpperCase() + r.type.slice(1)
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} og ${names[names.length - 1]}`
  const parts = who.split(' ')
  parts[parts.length - 1] = genitive(parts[parts.length - 1])
  return `${parts.join(' ')} ${r.type}`
}
