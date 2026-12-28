import type { AppData, Recipe } from '../types'
import type { HiddenPayment, WalletPayment } from './walletNative'
import { addDays, dayName, fromKey, shortDate, startOfWeek, toKey, weekDays, weekNumber } from './dates'
import { currentChanges } from './hapsChanges'
import type { PlanChange } from './hapsChanges'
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

export function hapsMessages(data: AppData, recipes: Recipe[], waiting: WalletPayment[], hidden: HiddenPayment[], changes: PlanChange[], nameOf: (userId: string) => string | undefined, now = new Date()): HapsMessage[] {
  const out: HapsMessage[] = []
  const { settings, plan, shopping } = data
  const today = toKey(now)
  const open = shopping.filter((i) => !i.checked)

  for (const p of waiting)
    out.push({ id: `koeb-${p.id}`, icon: 'budget', kind: 'svar', title: 'Var det madindkøb?', text: `${p.merchant || 'Ukendt butik'}, ${formatKr(p.amount)} Svar, så Budget passer.`, hash: 'budget' })

  for (const h of hidden)
    out.push({ id: `skjult-${h.id}`, icon: 'budget', kind: 'svar', title: 'Hvad kostede det?', text: `Telefonen skjulte beløbet for et Wallet-køb den ${shortDate(new Date(h.time)).replace(/\.$/, '')}. Skriv det, så Budget passer.`, hash: 'budget' })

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

  const byId = new Map(recipes.map((r) => [r.id, r]))
  const dayText = (k: string) => (k === today ? 'i dag' : k === toKey(addDays(now, 1)) ? 'i morgen' : dayName(fromKey(k)))
  const swapped = currentChanges(changes, plan, today)
  for (const by of new Set(swapped.map((c) => c.by))) {
    const mine = swapped.filter((c) => c.by === by)
    const who = nameOf(by) ?? 'En i husstanden'
    const dish = byId.get(mine[0].now)?.title ?? plan[mine[0].key]?.note ?? 'en anden ret'
    const days = mine.map((c) => dayText(c.key))
    out.push({
      id: `aendring-${mine.map((c) => c.key + c.now).join()}`,
      icon: 'edit',
      kind: 'nyt',
      title: mine.length === 1 ? `${who} har byttet en ret` : `${who} har byttet ${mine.length} retter`,
      text: mine.length === 1 ? `${cap(days[0])}: ${dish}` : `${cap(days.slice(0, -1).join(', '))} og ${days[days.length - 1]}.`,
      hash: mine.every((c) => next.includes(c.key)) ? 'naesteuge' : 'kalender',
    })
  }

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
export const forgetSeen = () => localStorage.removeItem(SEEN_KEY)
