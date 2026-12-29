// Widgetten på Androids hjemmeskærm (android/.../HapzerWidget.java). Den kan ikke selv læse Hapzers data,
// så de næste dages retter og indkøbslisten gives videre her, hver gang noget ændres.
// Den anden vej kommer de varer, der er krydset af i widgetten.
import { Capacitor, registerPlugin } from '@capacitor/core'
import haps from '../assets/haps/haps-sulten.svg'
import { photoFor } from '../data/recipePhotos'
import { canonicalId } from '../data/duplicates'
import { allRecipes, getData, onDataChange, toggleShoppingItem } from '../store'
import { displayName, getSync, onSyncChange } from '../sync/sync'
import type { AppData, Ingredient, Recipe } from '../types'
import { addDays, toKey } from './dates'
import { ingredientIcon, recipeIcon } from './ingredientIcons'
import { aisleOrder, cap, formatBuyAmount } from './ingredients'
import { cookMinutes, leftoverCovered } from './leftovers'
import { shopItemIcon } from './staples'
import { timeColor, timeLabel, timeSteps } from './timeLabel'
import { canSave, isNativeApp } from './walletNative'

interface Tick {
  id: string
  checked: boolean
  /** Hvornår der blev trykket. Er varen trykket på igen imens, bliver det nye kryds liggende */
  time: number
}

interface WidgetPlugin {
  getTicks(): Promise<{ ticks: Tick[] }>
  missingImages(o: { keys: string[] }): Promise<{ keys: string[] }>
  putImage(o: { key: string; data: string }): Promise<void>
  save(o: { data: WidgetData; images: string[]; fetched: Tick[] }): Promise<void>
  clear(): Promise<void>
  addListener(event: 'tick', fn: () => void): Promise<unknown>
  addListener(event: 'open', fn: (o: { hash: string }) => void): Promise<unknown>
}

const Widget = registerPlugin<WidgetPlugin>('HapzerWidget')

/** Ældre app-filer mangler widgetten og skal opdateres først */
const supported = () => isNativeApp() && Capacitor.isPluginAvailable('HapzerWidget')

interface WidgetDay {
  name: string
  sub: string
  time?: string
  /** 0 (hurtig) til 4 (lang tid): farven på tiden */
  timeLevel?: number
  image?: string
  /** Et foto fylder hele feltet. Haps og råvareikoner står frit på en farvet flade */
  photo?: boolean
  /** Der er ikke valgt en ret: vis "Vælg ret" i stedet for indkøb */
  pick?: boolean
}

interface WidgetData {
  days: Record<string, WidgetDay>
  shopping: { id: string; name: string; amount: string; icon: string; checked: boolean }[]
}

/** Billederne: nøgle → adresse */
type Images = Map<string, { src: string; kind: 'photo' | 'art' | 'icon' }>

/** Åbnes Hapzer ikke i en uge, beder widgetten om det */
const DAYS_AHEAD = 8
const NOTE_BANNERS: Record<string, string> = { Rester: 'rester', 'Ude at spise': 'ude-at-spise', Takeaway: 'takeaway', 'Hos familie': 'hos-familie' }

/** Kort, fast nøgle til et billede. Skifter billedet adresse, bliver det hentet igen */
const imageKey = (src: string) => {
  let h = 5381
  for (let i = 0; i < src.length; i++) h = ((h * 33) ^ src.charCodeAt(i)) >>> 0
  return `b${h.toString(36)}-${src.length}`
}

/** "Bò lúc lắc (Rystet oksekød med ris)" → navn og forklaring */
export const splitTitle = (title: string): [string, string] => {
  const m = /^(.+?)\s*\((.+)\)\s*$/.exec(title)
  return m ? [m[1], cap(m[2])] : [title, '']
}

export function widgetData(data: AppData, recipes: Recipe[], now = new Date()): { data: WidgetData; images: Images } {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const images: Images = new Map()
  const image = (src: string, kind: 'photo' | 'art' | 'icon') => {
    const key = imageKey(`${kind}:${src}`)
    images.set(key, { src, kind })
    return key
  }

  const days: WidgetData['days'] = {}
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const key = toKey(addDays(now, i))
    const meal = data.plan[key]
    const recipe = meal?.recipeId ? (byId.get(meal.recipeId) ?? byId.get(canonicalId(meal.recipeId))) : undefined
    if (recipe) {
      const minutes = cookMinutes(recipe, recipes, (ing: Ingredient) => leftoverCovered(ing, key, data.plan, byId))
      const [name, sub] = splitTitle(recipe.title)
      const local = photoFor(recipe)
      const photo = recipe.image ?? (local?.kind === 'local' ? local.src : undefined)
      const icon = recipeIcon(recipe)
      days[key] = {
        name,
        sub,
        ...(minutes ? { time: timeLabel(minutes), timeLevel: timeSteps.indexOf(timeColor(minutes)) } : {}),
        ...(photo ? { image: image(photo, 'photo'), photo: true } : icon ? { image: image(icon, 'art') } : {}),
      }
      continue
    }
    const note = meal?.away ? 'Ude at spise' : meal?.note
    if (note) {
      const banner = NOTE_BANNERS[note]
      days[key] = {
        name: note,
        sub: note === 'Rester' ? 'Brug det, I har fra før' : banner ? 'Ingen madlavning' : '',
        ...(banner ? { image: image(`${import.meta.env.BASE_URL}notes/${banner}-banner.webp`, 'photo'), photo: true } : {}),
      }
    } else days[key] = { name: 'Hvad skal I have?', sub: 'Der er ikke valgt en ret endnu', image: image(haps, 'art'), pick: true }
  }

  // Som i "Jeg handler nu": butikkens afdelinger, og det, der er i kurven, til sidst
  const rank = (i: AppData['shopping'][number]) => (i.checked ? 100 : 0) + aisleOrder.indexOf(i.aisle)
  const shopping = [...data.shopping]
    .sort((a, b) => rank(a) - rank(b))
    .map((i) => {
      // null: varen har bevidst intet ikon (fx husholdning)
      const own = shopItemIcon(i.name, i.aisle)
      const icon = own === undefined ? ingredientIcon(i.name) : own
      return {
        id: i.id,
        name: cap(i.name),
        amount: i.amount != null || i.unit ? formatBuyAmount(i.amount, i.unit, i.name) : '',
        icon: icon ? image(icon, 'icon') : '',
        checked: i.checked,
      }
    })
  return { data: { days, shopping }, images }
}

/** Tegn billedet i den størrelse, widgetten bruger, som base64 uden "data:"-delen */
async function draw({ src, kind }: { src: string; kind: 'photo' | 'art' | 'icon' }): Promise<string> {
  const img = new Image()
  img.src = src
  await img.decode()
  const [w, h] = kind === 'photo' ? [720, 540] : kind === 'art' ? [360, 360] : [96, 96]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')!
  const iw = img.naturalWidth || w
  const ih = img.naturalHeight || h
  const k = kind === 'photo' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih)
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k)
  return canvas.toDataURL(kind === 'photo' ? 'image/jpeg' : 'image/png', 0.85).split(',')[1]
}

/** Hent krydserne fra widgetten ind på den fælles liste */
function applyTicks(ticks: Tick[]) {
  const { session } = getSync()
  const me = session ? displayName(session) : undefined
  for (const t of ticks) {
    const item = getData().shopping.find((i) => i.id === t.id)
    if (item && item.checked !== t.checked) toggleShoppingItem(t.id, me)
  }
}

/** Det, telefonen sidst fik, så uændrede data ikke sendes igen */
let last = ''

async function update() {
  const { phase, localOnly } = getSync()
  if (!localOnly && (phase === 'signed-out' || phase === 'no-household')) {
    if (last !== 'none') await Widget.clear()
    last = 'none'
    return
  }
  // Krydserne må først hentes, når husstanden er klar. Ellers bliver de overskrevet (se walletNative.ts)
  if (!canSave()) return
  const { ticks } = await Widget.getTicks()
  if (!canSave()) return
  applyTicks(ticks)

  const state = getData()
  const { data, images } = widgetData(state, allRecipes(state))
  const next = JSON.stringify(data)
  if (next === last && !ticks.length) return
  const keys = [...images.keys()]
  const { keys: missing } = await Widget.missingImages({ keys })
  // Teksten først: billederne kan tage tid, og Hapzer kan blive lukket imens
  if (missing.length) await Widget.save({ data, images: keys, fetched: ticks })
  // Ét billede, der ikke kan hentes (fx uden net), må ikke stoppe resten
  let failed = false
  for (const key of missing) {
    try {
      await Widget.putImage({ key, data: await draw(images.get(key)!) })
    } catch {
      failed = true
    }
  }
  await Widget.save({ data, images: keys, fetched: ticks })
  last = failed ? '' : next
}

let queue: Promise<void> = Promise.resolve()
/** Én ad gangen, så en gammel udgave aldrig lander oven på en ny */
const refresh = () => (queue = queue.then(update).catch((e) => console.error('widget', e)))

let timer: ReturnType<typeof setTimeout> | undefined
const refreshSoon = () => {
  clearTimeout(timer)
  timer = setTimeout(() => void refresh(), 600)
}

let started = false
/** Startes én gang fra main.tsx */
export function startWidget() {
  if (started || !supported()) return
  started = true
  void Widget.addListener('open', ({ hash }) => {
    location.hash = hash
  })
  void Widget.addListener('tick', () => void refresh())
  onDataChange(refreshSoon)
  onSyncChange(refreshSoon)
  // Når appen forlades, skal en ændring lige før nå med ud på hjemmeskærmen
  document.addEventListener('visibilitychange', () => void refresh())
  refreshSoon()
}
