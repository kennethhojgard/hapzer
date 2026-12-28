// Lange sammensatte ord deles ved sammensætningen (med bindestreg), aldrig midt i et ord
const JOINTS = ['brænde|nælde', 'jomfru|hummer', 'stenbider|rogn', 'torske|rogn', 'persille|rod', 'knold|selleri', 'stikkels|bær', 'peber|frugt', 'butter|nut', 'forårs|løg', 'rosen|kål', 'savoj|kål', 'spids|kål', 'blom|kål', 'grøn|kål', 'hvid|kål', 'rød|kål', 'rød|bede', 'rød|spætte', 'jord|skok', 'jord|bær', 'gule|rødder', 'rod|frugt', 'brom|bær', 'hind|bær', 'blå|bær', 'sol|bær', 'kirse|bær']
export const softSeason = (label: string) => {
  const hit = JOINTS.find((j) => label.toLowerCase().endsWith(j.replace('|', '')))
  if (!hit) return label
  const tail = hit.split('|')[1]
  return `${label.slice(0, label.length - tail.length)}\u00AD${label.slice(label.length - tail.length)}`
}

/** Sidste led i de lange råvarenavne. De længste står først, så "skimmelost" vinder over "ost" */
const TAILS = [
  'tortillas', 'shire', 'momme', 'mørbrad', 'skulder', 'tyndsteg', 'koteletter', 'schnitzler', 'strimler', 'overlår', 'muslinger', 'skimmelost', 'marmelade', 'croutoner', 'pitabrød', 'syltetøj', 'hvedemel', 'bouillon', 'krydderi', 'junkere', 'terning', 'fileter', 'tomater', 'græskar', 'blommer', 'hjerter', 'culotte', 'rødder', 'bønner', 'nødder', 'nælder', 'skaller', 'kerner', 'plader', 'skinke', 'skanke', 'vinger', 'pulver', 'eddike', 'fløde', 'haler', 'pasta', 'peber', 'sauce', 'brød', 'olie', 'rogn', 'steg', 'ryg', 'ost', 'frø',
]

/** Ord, der skal kunne deles to steder på de smalleste telefoner */
const TWICE = ['jomfru|hummer|haler', 'madlav|nings|fløde', 'väster|botten|ost', 'spids|kommen|frø']

/** Bløde bindestreger i lange ord, så et navn som "Hokkaidogræskar" deles rigtigt på et smalt kort */
export const softLong = (label: string) =>
  label
    .split(' ')
    .map((word) => {
      const twice = TWICE.find((t) => t.replaceAll('|', '') === word.toLowerCase())
      if (twice) return word[0] + twice.slice(1).replaceAll('|', '\u00AD')
      const tail = word.length >= 10 && TAILS.find((t) => word.toLowerCase().endsWith(t) && word.length - t.length >= 3)
      return tail ? `${word.slice(0, -tail.length)}\u00AD${word.slice(-tail.length)}` : word
    })
    .join(' ')
