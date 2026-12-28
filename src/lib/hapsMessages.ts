import type { AppData, Recipe } from '../types'
import type { WalletPayment } from './walletNative'
import { addDays, dayName, fromKey, startOfWeek, toKey, weekDays, weekNumber } from './dates'
import { cap } from './ingredients'
import { prefsOf, summarizeWeek } from './planner'
import { formatKr, offerFor } from './prices'
import { hasShopDays, isShopDay, tripFor } from './shopDays'

/**
 * Beskederne hos Haps. De regnes ud fra husstandens data og gemmes ikke, så en besked forsvinder af sig selv,
 * når tingen er klaret. Reglen er: Haps fortæller kun det, der venter på et svar, eller som er ændret.
 * Aftensmaden i aften, optøning og selve indkøbsdagen klarer telefonens påmindelser, så de er ikke her.
 */
export interface HapsMessage {
  /** Fast navn, så en læst besked ikke tæller igen */
  id: string
  icon: string
  title: string
  text: string
  hash: string
  /** svar = venter på jer, nyt = en anden har ændret noget. Begge tæller på mærket. tip = står kun på listen */
  kind: 'svar' | 'nyt' | 'tip'
}

/** Noget, en anden i husstanden har ændret, mens man ikke kiggede */
export interface HapsChange {
  id: string
  title: string
  text: string
  hash: string
  icon: string
}

export function hapsMessages(data: AppData, recipes: Recipe[], waiting: WalletPayment[], changes: HapsChange[], now = new Date()): HapsMessage[] {
  const out: HapsMessage[] = []
  const { settings, plan, shopping } = data
  const today = toKey(now)
  const open = shopping.filter((i) => !i.checked)

  for (const p of waiting)
    out.push({ id: `koeb-${p.id}`, icon: 'budget', kind: 'svar', title: 'Var det madindkøb?', text: `${p.merchant || 'Ukendt butik'}, ${formatKr(p.amount)} Svar, så Budget passer.`, hash: 'budget' })

  // Samme dage som kortet "Næste uge er klar" i Kalender: fredag til søndag, indtil ugen er godkendt
  const monday = addDays(startOfWeek(now), 7)
  const next = weekDays(monday).map(toKey)
  const planned = next.filter((k) => plan[k]?.recipeId).length
  if ([0, 5, 6].includes(now.getDay()) && planned && !(settings.approvedWeeks ?? []).includes(next[0]))
    out.push({ id: `uge-${next[0]}`, icon: 'kalender', kind: 'svar', title: `Uge ${weekNumber(monday)} er klar til jer`, text: `${planned} ${planned === 1 ? 'ret' : 'retter'}. Byt det, I ikke har lyst til, og godkend.`, hash: 'naesteuge' })

  // Kun når der mangler noget: påmindelsen om indkøbsdagen siger ikke, om listen er lavet
  const { shopDays } = settings
  if (hasShopDays(shopDays)) {
    const day = [today, toKey(addDays(now, 1))].find((k) => isShopDay(shopDays, k))
    const covered = day ? tripFor(shopDays, day).covers.filter((k) => plan[k]?.recipeId) : []
    if (day && covered.length && !shopping.some((i) => i.source === 'plan'))
      out.push({ id: `liste-${day}`, icon: 'indkob', kind: 'svar', title: 'Indkøbslisten mangler', text: `I handler ${day === today ? 'i dag' : 'i morgen'}. Hent varerne fra madplanen.`, hash: 'indkob' })
  }

  for (const c of changes) out.push({ ...c, id: `aendring-${c.id}`, kind: 'nyt' })

  // Tilbud på noget, der står på listen: én samlet besked om ugen
  const hits = open.map((i) => ({ name: i.name, store: offerFor(i.name)?.store })).filter((h) => h.store)
  if (hits.length)
    out.push({ id: `tilbud-${toKey(startOfWeek(now))}`, icon: 'coin', kind: 'tip', title: `${hits.length} ${hits.length === 1 ? 'vare' : 'varer'} på listen er på tilbud`, text: `${hits.slice(0, 3).map((h) => `${cap(h.name)} hos ${h.store}`).join(', ')}${hits.length > 3 ? ' og mere' : ''}`, hash: 'indkob' })

  const budget = prefsOf(settings.planPrefs).weeklyBudget
  const cost = summarizeWeek(recipes, plan, weekDays(startOfWeek(now)).map(toKey), settings.defaultServings).cost
  if (budget && cost - budget >= 50)
    out.push({ id: `budget-${toKey(startOfWeek(now))}`, icon: 'budget', kind: 'tip', title: 'Ugens madplan er over budgettet', text: `Ca. ${formatKr(cost - budget)} over. I kan gøre den billigere med Tilpas ugen.`, hash: 'kalender' })

  // Samme grænse som den røde alder i Fryser
  const old = (settings.freezer ?? []).filter((f) => Date.parse(today) - Date.parse(f.added) > 90 * 86_400_000)
  if (old.length)
    out.push({ id: `fryser-${old.map((f) => f.added).join()}`, icon: 'snow', kind: 'tip', title: 'Har ligget længe i fryseren', text: `${cap(old[0].line)} siden ${dayName(fromKey(old[0].added)) && new Date(old[0].added + 'T12:00').toLocaleDateString('da-DK', { day: 'numeric', month: 'long' })}.`, hash: 'indkob/fryser' })
  return out
}

const SEEN_KEY = 'hapzer:haps-laest'
const CHANGES_KEY = 'hapzer:haps-aendringer'
const read = <T,>(key: string): T[] => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export const seenMessages = () => read<string>(SEEN_KEY)
/** Kun de beskeder, der findes nu, huskes, så listen ikke vokser */
export const saveSeen = (ids: string[]) => localStorage.setItem(SEEN_KEY, JSON.stringify(ids))
/** Fyldes af sync/, når udkastet er godkendt: rækkerne i databasen ved allerede, hvem der ændrede dem (updated_by) */
export const loadChanges = () => read<HapsChange>(CHANGES_KEY)
