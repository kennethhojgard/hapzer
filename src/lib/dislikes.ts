import type { Recipe } from '../types'

/**
 * Fravalg: ting en person ikke kan lide eller ikke spiser. Grupperet som i en butik,
 * så det er let at finde. match er ord i ingrediensnavne og titler, except er ting der
 * ligner, men er i orden (friske tomater er fravalgt, men flåede tomater er fine).
 */
export interface Dislike {
  id: string
  label: string
  match: string[]
  except?: string[]
  /** Ingrediensord, hvis ikon vises på knappen. Mangler = intet ikon endnu */
  icon?: string
}

export const DISLIKE_GROUPS: { group: string; items: Dislike[] }[] = [
  {
    group: 'Frisk grønt',
    items: [
      { id: 'friske-tomater', icon: 'tomater', label: 'Friske tomater', match: ['tomat'], except: ['flåede', 'hakkede tomater', 'tomatpuré', 'tomatpure', 'passata', 'ketchup', 'tomatsauce', 'soltørrede', 'tomatsuppe', 'dåse'] },
      { id: 'svampe', icon: 'svampe', label: 'Svampe', match: ['svampe', 'champignon', 'portobello', 'shiitake', 'kantarel', 'østershat', 'karl johan'] },
      { id: 'loeg', icon: 'løg', label: 'Løg', match: ['løg'], except: ['hvidløg', 'purløg', 'forårsløg'] },
      { id: 'hvidloeg', icon: 'hvidløg', label: 'Hvidløg', match: ['hvidløg'] },
      { id: 'koriander', icon: 'frisk koriander', label: 'Frisk koriander', match: ['koriander'], except: ['stødt koriander', 'korianderfrø'] },
      { id: 'peberfrugt', icon: 'peberfrugt', label: 'Peberfrugt', match: ['peberfrugt', 'paprika (frisk)'] },
      { id: 'aubergine', icon: 'aubergine', label: 'Aubergine', match: ['aubergine'] },
      { id: 'squash', icon: 'squash', label: 'Squash', match: ['squash', 'courgette'], except: ['butternut'] },
      { id: 'oliven', icon: 'oliven', label: 'Oliven', match: ['oliven'], except: ['olivenolie'] },
      { id: 'avocado', icon: 'avocado', label: 'Avocado', match: ['avocado', 'avokado', 'guacamole'] },
      { id: 'rosenkaal', icon: 'rosenkål', label: 'Rosenkål', match: ['rosenkål'] },
      { id: 'selleri', icon: 'bladselleri', label: 'Selleri', match: ['selleri'] },
      { id: 'roedbeder', icon: 'rødbeder', label: 'Rødbeder', match: ['rødbede'] },
      { id: 'chili', icon: 'chili', label: 'Stærk chili', match: ['chili', 'jalapeño', 'jalapeno', 'sriracha', 'sambal'], except: ['sød chili', 'chilisauce (sød)'] },
      { id: 'agurk', icon: 'agurk', label: 'Agurk', match: ['agurk'], except: ['syltede agurker', 'agurkesalat'] },
      { id: 'spinat', icon: 'spinat', label: 'Spinat', match: ['spinat'] },
    ],
  },
  {
    group: 'Kød',
    items: [
      { id: 'lever', icon: 'leverpostej', label: 'Lever og leverpostej', match: ['lever', 'leverpostej', 'paté'] },
      { id: 'indmad', icon: 'oksehjerte', label: 'Indmad (hjerte, nyre, tunge)', match: ['hjerte', 'nyre', 'tunge', 'indmad', 'kalvebrisle'] },
      { id: 'svin', icon: 'svinekam', label: 'Svinekød', match: ['svin', 'flæsk', 'bacon', 'skinke', 'medister', 'kotelet', 'mørbrad', 'hamburgerryg', 'chorizo', 'pølse', 'spareribs', 'pancetta', 'serrano', 'prosciutto', 'nakke'] },
      { id: 'okse', icon: 'oksebov', label: 'Oksekød', match: ['okse', 'bøf', 'entrecote', 'tykkam', 'culotte', 'hakket kalv', 'kalv', 'roastbeef', 'tatar'] },
      { id: 'lam', icon: 'lammeskulder', label: 'Lam', match: ['lam'], except: ['salami', 'lampe'] },
      { id: 'vildt', icon: 'hjortekølle', label: 'Vildt', match: ['hjort', 'rådyr', 'vildt', 'fasan', 'vildsvin', 'hare'] },
      { id: 'and', icon: 'andebryst', label: 'And og gås', match: ['and ', 'andebryst', 'andelår', 'hel and', 'gås', 'andesteg'] },
    ],
  },
  {
    group: 'Fisk og skaldyr',
    items: [
      { id: 'rejer', icon: 'rejer', label: 'Rejer', match: ['rejer', 'reje', 'scampi'] },
      { id: 'muslinger', icon: 'blåmuslinger', label: 'Muslinger', match: ['musling'] },
      { id: 'blaeksprutte', icon: 'blæksprutte', label: 'Blæksprutte', match: ['blæksprutte', 'calamari'] },
      { id: 'laks', icon: 'laks', label: 'Laks', match: ['laks'], except: ['laksa'] },
      { id: 'tun', icon: 'tun', label: 'Tun', match: ['tun'], except: ['tunge'] },
      { id: 'sild', icon: 'makrel', label: 'Sild og makrel', match: ['sild', 'makrel'] },
      { id: 'roeget-fisk', icon: 'røget makrel', label: 'Røget fisk', match: ['røget laks', 'røget makrel', 'røget sild', 'røget ål', 'røget fisk'] },
    ],
  },
  {
    group: 'Mejeri og æg',
    items: [
      { id: 'blaaskimmel', icon: 'blåskimmelost', label: 'Blåskimmelost', match: ['blåskimmel', 'gorgonzola', 'roquefort', 'danablu'] },
      { id: 'feta', icon: 'feta', label: 'Feta', match: ['feta', 'salatost'] },
      { id: 'gedeost', icon: 'gedeost', label: 'Gedeost', match: ['gedeost', 'chèvre', 'chevre'] },
      { id: 'hytteost', icon: 'hytteost', label: 'Hytteost', match: ['hytteost'] },
      { id: 'kogte-aeg', icon: 'æg', label: 'Kogte æg', match: ['hårdkogte æg', 'kogte æg', 'blødkogte æg'] },
    ],
  },
  {
    group: 'Andet',
    items: [
      { id: 'kokos', icon: 'kokosnød', label: 'Kokos', match: ['kokos'] },
      { id: 'rosiner', icon: 'rosiner', label: 'Rosiner og tørret frugt', match: ['rosiner', 'svesker', 'tørrede abrikoser', 'dadler', 'tranebær (tørrede)'] },
      { id: 'kapers', icon: 'kapers', label: 'Kapers', match: ['kapers'] },
      { id: 'ansjoser', icon: 'ansjoser', label: 'Ansjoser', match: ['ansjos'] },
      { id: 'kanel', icon: 'kanel', label: 'Kanel', match: ['kanel'] },
      { id: 'lakrids', icon: 'lakrids', label: 'Lakrids og anis', match: ['lakrids', 'anis', 'fennikel'] },
    ],
  },
]

const all = new Map(DISLIKE_GROUPS.flatMap((g) => g.items.map((i) => [i.id, i] as const)))
export const dislikeById = (id: string) => all.get(id)

const hits = (text: string, d: Dislike) => {
  let t = ` ${text} `
  for (const e of d.except ?? []) t = t.split(e).join(' ')
  return d.match.some((m) => t.includes(m))
}

/** Hvilke af personens fravalg rammer retten. Ser på titel og ingredienser */
export const dislikeHit = (r: Recipe, dislikes: string[]): string[] => {
  if (!dislikes.length) return []
  const names = r.ingredients.map((i) => ` ${i.name.toLowerCase()} `)
  const title = r.title.toLowerCase()
  const out: string[] = []
  for (const id of dislikes) {
    const d = all.get(id)
    if (!d) continue
    if (names.some((n) => hits(n, d)) || hits(title, d)) out.push(d.label)
  }
  return out
}
