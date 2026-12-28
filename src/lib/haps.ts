import type { AppData, Recipe } from '../types'
import { canonicalId } from '../data/duplicates'
import { chainName } from '../offers/chains'
import type { MatchedOffer } from '../offers/match'
import { keyFor } from '../offers/match'
import { monthlySpend } from '../receipts/learned'
import { allergenLabel, fitsHousehold, recipeConflicts } from './allergens'
import { rankStores } from './bestStore'
import { birthdayLabel, birthdaysOn } from './birthdays'
import { addDays, dayName, fromKey, shortDate, startOfWeek, toKey, weekDays } from './dates'
import { DISLIKE_GROUPS } from './dislikes'
import { canMake } from './equipment'
import { atHome, cupboardOf, fridgeOf, freezerTerm, homeOf, ingredientHas } from './fridge'
import { guideFor } from './hapsGuides'
import { homeHits } from './homeHits'
import { cap, DEFAULT_PANTRY, formatBuyAmount, inPantry } from './ingredients'
import { cookMinutes, isLeftoverDish, leftoverCovered } from './leftovers'
import { prefsOf, proteinOf, summarizeWeek } from './planner'
import { prepAhead } from './prepAhead'
import { formatKr, mealCost, normalUnitPrice, offerFor, perServingOn, recipeCost } from './prices'
import { inSeasonNow, monthNamesLong, seasonInfo } from './season'
import { hasShopDays, nextTrip } from './shopDays'
import { foodStaples, stapleName } from './staples'
import { averageRating, isFavorite } from './taste'
import { needsThawing, toThaw } from './thaw'
import { fitsTheme, type ThemeId } from './themes'

/**
 * "Spørg Haps": slår op i husstandens egne data og svarer med faste sætninger. Ingen AI og intet net,
 * så spørgsmålet forlader aldrig telefonen. Kan Haps ikke svare, siger Haps det og foreslår noget andet.
 * Haps ejer ingen funktioner: hvert svar fører hen til det sted i appen, hvor tingen bor.
 */
export type HapsTab = 'kalender' | 'opskrifter' | 'indkob' | 'budget' | 'profil'

export interface HapsDish {
  id: string
  /** Fx "I morgen" eller "Mangler 2: løg, fløde" */
  note?: string
  servings?: number
  planKey?: string
}
export interface HapsAnswer {
  text: string
  dishes?: HapsDish[]
  rows?: { label: string; value?: string }[]
  /** Stedet i appen, hvor man kan se mere eller rette */
  link?: { label: string; hash: string }
  /** Guiden, der viser det på skærmen (se hapsGuides.ts) */
  guide?: string
  /** Forslag til næste spørgsmål */
  ask?: string[]
  /** Varer, der skal skrives på indkøbslisten (det eneste, Haps selv ændrer; kan fortrydes) */
  add?: string
  unknown?: boolean
}
export interface HapsContext {
  data: AppData
  recipes: Recipe[]
  offers: { matched: MatchedOffer[]; best: MatchedOffer[] }
  tab: HapsTab
  now?: Date
}

/** Genveje, der passer til den fane, man står på */
export const HAPS_ASK: Record<HapsTab, string[]> = {
  kalender: ['Hvad skal vi have i aften?', 'Hvad får vi resten af ugen?', 'Skal noget forberedes til i morgen?', 'Hvornår skal vi have fisk?'],
  opskrifter: ['Hvad kan jeg lave med kylling?', 'Hvad kan vi lave med det, vi har?', 'Noget nemt under 30 minutter', 'Hvad er i sæson nu?'],
  indkob: ['Hvad mangler på listen?', 'Hvad er på tilbud?', 'Hvor er det bedst at handle?', 'Hvornår skal vi handle?'],
  budget: ['Hvor meget har vi brugt i denne uge?', 'Hvor meget har vi brugt i denne måned?', 'Hvad koster ugens madplan?', 'Hvad er ugens dyreste ret?'],
  profil: ['Hvem kan ikke tåle noget?', 'Hvornår er den næste fødselsdag?', 'Hvad er vores favoritter?', 'Hvor slår jeg påmindelser til?'],
}

const clean = (q: string) =>
  q
    .toLowerCase()
    .replace(/[?!."”“]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(hej |hey )?haps,? (?=\S)/, '')
    .replace(/^(hej|hey),? (?=\S)/, '')
    .replace(/^(kan|vil|gider) du (lige |godt )?/, '')

const list = (a: string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} og ${a[a.length - 1]}`)
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const lower = (s: string) => s.charAt(0).toLocaleLowerCase('da-DK') + s.slice(1)

const WEEKDAYS: [RegExp, number][] = [
  [/\bsøndag/, 0], [/\bmandag/, 1], [/\btirsdag/, 2], [/\bonsdag/, 3], [/\btorsdag/, 4], [/\bfredag/, 5], [/\blørdag/, 6],
]
/** Dagen i spørgsmålet. En ugedag er den næste af slagsen, i dag tæller med */
function dayIn(q: string, now: Date): Date | undefined {
  if (/overmorgen/.test(q)) return addDays(now, 2)
  if (/i morgen/.test(q)) return addDays(now, 1)
  if (/i går/.test(q)) return addDays(now, -1)
  const w = WEEKDAYS.find(([re]) => re.test(q))
  if (w) {
    const back = /\bi (søn|man|tirs|ons|tors|fre|lør)dags\b|sidste/.test(q)
    const diff = (w[1] - now.getDay() + 7) % 7
    return addDays(now, back ? diff - 7 : diff)
  }
  if (/i dag|i aften|aftensmad/.test(q)) return now
  return undefined
}

/** Ord, der ikke siger noget om, hvad man vil spise */
const STOP = new Set(
  'hvad hvilke hvilken hvordan hvor hvornår kan kunne skal skulle vil jeg vi man du i mig os der er har have få får lave laver lav spise spiser mad maden madlavning aftensmad aftensmaden middag ret retter retten opskrift opskrifter opskrifterne med uden af til på og eller en et den det de som noget nogle nogen find finde vis søg søge foreslå forslag idé ide ideer idéer inspiration god gode godt lækker lækkert lidt meget gerne lyst for fra ud over under max højst minut minutter min time timer aften dag dage ugen uge morgen hverdag hurtig hurtigt hurtige nem nemt nemme let lette sund sundt sunde ny nye nyt billig billigt billige bruge brug ligger hjemme derhjemme haps giv ønsker noget køkkenet mellem omkring tak så også bare må gang næste sæson vores køkken alle allerede flere andet andre vej lige nu børn børnene ingen glad glade om at denne mange lang tid tager prøv prøve passer laves kunne vegetarisk vegetar kødfri kødfrit kødløs suppe supper salat hygge'.split(' '),
)

const TYPES: [RegExp, ThemeId, string][] = [
  [/vegeta|kødfri|kødløs|uden kød/, 'vegetar', 'uden kød'],
  [/\bsuppe/, 'suppe', 'blandt supper og gryderetter'],
  [/\bsalat/, 'salat', 'blandt salaterne'],
  [/\b(nem|nemt|nemme|let at lave)\b/, 'nem', 'blandt de nemme'],
  [/hygge/, 'hygge', 'blandt hyggemaden'],
  [/\bfisk\b|fiskeret/, 'fisk', 'med fisk'],
]

export function askHaps(raw: string, ctx: HapsContext): HapsAnswer {
  const a = answer(raw, ctx)
  // "700 kr." og "30. dec." slutter selv med punktum
  return { ...a, text: a.text.replace(/\.\.+/g, '.') }
}

function answer(raw: string, ctx: HapsContext): HapsAnswer {
  const q = clean(raw)
  const { data, recipes, offers, tab } = ctx
  const now = ctx.now ?? new Date()
  const today = toKey(now)
  const { settings, plan, shopping } = data
  const month = now.getMonth() + 1
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const recipeOf = (id?: string) => (id ? (byId.get(id) ?? byId.get(canonicalId(id))) : undefined)
  const suitable = (r: Recipe) => canMake(r, settings.equipment) && fitsHousehold(r, settings)
  const open = shopping.filter((i) => !i.checked)
  const week = weekDays(startOfWeek(now)).map(toKey)
  const nextWeek = week.map((k) => toKey(addDays(fromKey(k), 7)))
  const dayLabel = (k: string) => (k === today ? 'I dag' : k === toKey(addDays(now, 1)) ? 'I morgen' : `${cap(dayName(fromKey(k)))} ${shortDate(fromKey(k))}`)
  const dishOn = (k: string): HapsDish | undefined => {
    const r = recipeOf(plan[k]?.recipeId)
    return r && { id: r.id, note: dayLabel(k), servings: plan[k].servings, planKey: k }
  }
  const planOf = (keys: string[], what: string, hash = 'kalender'): HapsAnswer => {
    const dishes = keys.map(dishOn).filter((d): d is HapsDish => !!d)
    const notes = keys.filter((k) => plan[k]?.note && !plan[k]?.recipeId).map((k) => ({ label: dayLabel(k), value: plan[k].note }))
    if (!dishes.length && !notes.length) return { text: `Der er ikke planlagt noget ${what} endnu.`, link: { label: 'Åbn Kalender', hash } }
    return { text: `${cap(what)} står der ${plural(dishes.length, 'ret', 'retter')} på madplanen.`, dishes, rows: notes, link: { label: 'Se det i Kalender', hash } }
  }

  if (!q) return { text: 'Skriv et spørgsmål, eller tryk på et af forslagene.', ask: HAPS_ASK[tab] }
  if (/^(hej|hey|hejsa|goddag|godaften|godmorgen|halløj)$/.test(q)) return { text: 'Hej! Hvad skal jeg slå op for jer?', ask: HAPS_ASK[tab] }
  if (/^(mange )?tak\b/.test(q)) return { text: 'Selv tak!', ask: HAPS_ASK[tab].slice(0, 2) }
  if (/^(hvad kan du|hjælp|hvem er du|hvad kan jeg spørge)/.test(q))
    return {
      text: 'Jeg slår op i jeres madplan, opskrifter, indkøbsliste, budget og profil, og jeg kan skrive varer på indkøbslisten. Korte spørgsmål virker bedst.',
      ask: [HAPS_ASK.kalender[0], HAPS_ASK.opskrifter[0], HAPS_ASK.indkob[1], HAPS_ASK.budget[0]],
    }

  // ---------- Skriv på indkøbslisten ----------
  const add =
    /^(?:skrive?|tilføje?|sæt|sætte|lægge?|læg|smide?|putte?|huske?|notere?)\s+(.+?)\s+(?:på|til)\s+(?:min\s+|vores\s+)?(?:indkøbs)?(?:listen|liste|sedlen|indkøbssedlen)$/.exec(q) ??
    /^(?:tilføj|husk at købe|husk|køb)\s+(.+)$/.exec(q) ??
    /^(?:vi|jeg) (?:mangler|er løbet tør for|skal købe)\s+(.+)$/.exec(q)
  if (add) return { text: '', add: add[1], link: { label: 'Se indkøbslisten', hash: 'indkob' } }

  // ---------- Hvor gør jeg det? ----------
  if (/(mørk|lys)t? (tilstand|udgave|tema)|dark ?mode|udseende/.test(q))
    return { text: 'Lys eller mørk vælger du under Profil, i indstillingerne. Det gælder kun på din egen telefon.', link: { label: 'Åbn indstillinger', hash: 'profil/indstillinger' } }
  const how: [RegExp, string, string, string][] = [
    [/påmindelse|notifikation|besked/, 'Beskeder og påmindelser er samlet bag klokken under Profil.', 'Åbn notifikationer', 'profil/notifikationer'],
    [/google|kalender/, 'Google Kalender forbinder du under Profil, i indstillingerne.', 'Åbn indstillinger', 'profil/indstillinger'],
    [/inviter|medlem|kode|konto|log ud|password|adgangskode|husstandens navn/, 'Husstanden og kontoen ligger under Profil, i indstillingerne.', 'Åbn indstillinger', 'profil/indstillinger'],
    [/indkøbsdag|butik/, 'Indkøbsdage og butikker vælger du under Indkøb, i indstillingerne.', 'Åbn indstillinger', 'indkob/indstillinger'],
    [/allergi|tåle|person|fødselsdag/, 'Personer, allergier og fødselsdage retter du under Profil. Tryk på blyanten ved personen.', 'Åbn Profil', 'profil'],
    [/udstyr|ovn|grill|airfryer|thermomix/, 'Køkkenudstyret vælger du under Profil, på fanen Mit køkken.', 'Åbn Mit køkken', 'profil/koekken'],
    [/fisk|vegetar|proteiner|kød|smag|variation|madplanen bygges/, 'Hvordan madplanen bygges, vælger du under Profil, på fanen Madplan.', 'Åbn Madplan', 'profil/madplan'],
    [/kvittering|bon\b|forbrug/, 'Kvitteringer gemmer du under Budget.', 'Åbn Budget', 'budget'],
    [/budget/, 'Budgettet for ugen skruer du op og ned på under Budget.', 'Åbn Budget', 'budget'],
    [/fryser/, 'Fryseren ligger under Indkøb, på fanen Derhjemme.', 'Åbn Fryser', 'indkob/fryser'],
    [/køleskab|skab|basisvare/, 'Det, I har hjemme, ligger under Indkøb, på fanen Derhjemme.', 'Åbn Derhjemme', 'indkob/koel'],
    [/ret|dag|uge|aftensmad/, 'Du skifter en ret i Kalender med den runde pil på dagen. Hele ugen laver du om med Tilpas ugen øverst.', 'Åbn Kalender', 'kalender'],
  ]
  if (/^(hvor|hvordan) (ændrer|retter|finder|skifter|slår|sætter|forbinder|inviterer|vælger|gemmer|scanner|bytter|tilføjer|fjerner|ser|laver jeg om|kan jeg (ændre|rette|finde|skifte|slå|vælge|invitere|se|bytte))|^(byt|skift|ændr|ret|slå) /.test(q)) {
    const h = how.find(([re]) => re.test(q))
    if (h) return { text: h[1], link: { label: h[2], hash: h[3] }, guide: guideFor(q)?.id }
  }
  if (/^hvordan |guide|vis mig hvordan|rundtur|kom(me)? i gang|tutorial/.test(q) && !/smagte|hvordan (koger|steger|bager|tilbereder)|hvordan laver (?!.*(indkøbsliste|madplan|ugen))/.test(q)) {
    const g = guideFor(q)
    if (g) return { text: `Det har jeg en guide til: ${g.title}.`, guide: g.id }
    return { text: 'Under Guider øverst viser jeg vej trin for trin. Her er en rundtur i det hele:', guide: 'rundtur' }
  }

  // ---------- Profil ----------
  const people = settings.people ?? []
  if (/fødselsdag|fylder/.test(q)) {
    const all = [...people, ...(settings.friends ?? [])]
    const who = all.filter((p) => q.split(' ').some((w) => w === p.name.toLowerCase() || w === `${p.name.toLowerCase()}s`))
    for (let i = 0; i < 366; i++) {
      const k = toKey(addDays(now, i))
      const hit = birthdaysOn(k, who.length ? who : all, who.length ? undefined : settings.birthdays)
      if (!hit.length) continue
      return { text: `${birthdayLabel(hit)} ${i === 0 ? 'i dag' : i === 1 ? 'i morgen' : `${dayName(fromKey(k))} den ${shortDate(fromKey(k))}`}${i > 1 ? `, om ${i} dage` : ''}.`, link: { label: 'Se personerne', hash: 'profil' } }
    }
    return { text: 'Jeg kan ikke finde en fødselsdag. Skriv fødselsdatoen på personen under Profil.', link: { label: 'Åbn Profil', hash: 'profil' } }
  }
  if (/allergi|allergisk|tåle|tåler|kan ikke lide|fravalg|bryder sig/.test(q)) {
    const disliked = (id: string) => DISLIKE_GROUPS.flatMap((g) => g.items).find((d) => d.id === id)?.label
    const rows = [...people, ...(settings.friends ?? [])]
      .map((p) => ({
        label: p.name,
        value: [
          p.allergens?.length ? `tåler ikke ${list(p.allergens.map((a) => lower(allergenLabel(a))))}` : '',
          p.dislikes?.length ? `vil helst undgå ${list(p.dislikes.map((d) => lower(disliked(d) ?? d)))}` : '',
        ]
          .filter(Boolean)
          .join(', '),
      }))
      .filter((r) => r.value)
    return rows.length
      ? { text: 'Det her står på jeres profiler. Madplanen vælger retter, der passer, men tjek altid pakken.', rows, link: { label: 'Se personerne', hash: 'profil' } }
      : { text: 'Der står ingen allergier eller fravalg på jeres profiler.', link: { label: 'Åbn Profil', hash: 'profil' } }
  }
  if (/favorit|livret|bedste retter|elsker/.test(q)) {
    const fav = recipes.filter((r) => isFavorite(r, settings.ratings)).sort((a, b) => (averageRating(settings.ratings, b.id) ?? 0) - (averageRating(settings.ratings, a.id) ?? 0))
    return fav.length
      ? { text: `I har ${plural(fav.length, 'favorit', 'favoritter')}.`, dishes: fav.slice(0, 8).map((r) => ({ id: r.id })), link: { label: 'Se favoritterne', hash: 'profil' } }
      : { text: 'I har ingen favoritter endnu. Tryk på hjertet på en ret, så kommer den med.', link: { label: 'Åbn Opskrifter', hash: 'opskrifter' } }
  }

  // ---------- Budget ----------
  const costOn = (k: string) => {
    const r = recipeOf(plan[k]?.recipeId)
    return r ? perServingOn(r, (ing) => leftoverCovered(ing, k, plan, byId)) * (plan[k].servings || settings.defaultServings) : 0
  }
  const budget = prefsOf(settings.planPrefs).weeklyBudget
  const toBudget = { label: 'Se Budget', hash: 'budget' }
  if (/dyreste|billigste ret/.test(q)) {
    const keys = (/næste uge/.test(q) ? nextWeek : week).filter((k) => costOn(k) > 0).sort((a, b) => (/billigste/.test(q) ? costOn(a) - costOn(b) : costOn(b) - costOn(a)))
    if (keys.length) return { text: `Det er retten ${lower(dayLabel(keys[0]))} til ca. ${formatKr(costOn(keys[0]))} for jer alle.`, dishes: [dishOn(keys[0])!], link: toBudget }
  }
  if (/brugt|forbrug|tilbage (i|af|på)|råd til/.test(q) && !/brugt op/.test(q)) {
    const receipts = data.receipts ?? []
    if (/måned|januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december/.test(q)) {
      const named = monthNamesLong.findIndex((m) => q.includes(m))
      const back = named >= 0 ? (now.getMonth() - named + 12) % 12 : /sidste måned/.test(q) ? 1 : 0
      const m = monthlySpend(receipts, now, back + 1)[0]
      const name = monthNamesLong[Number(m.month.slice(5)) - 1]
      return { text: `I ${name} har I brugt ${formatKr(m.total)} ifølge kvitteringerne${back ? '' : ' indtil nu'}.`, link: toBudget }
    }
    const last = /sidste uge/.test(q)
    const keys = last ? week.map((k) => toKey(addDays(fromKey(k), -7))) : week
    const spent = receipts.filter((r) => keys.includes(r.date)).reduce((s, r) => s + r.total, 0)
    const left = budget - spent
    return {
      text: `I har brugt ${formatKr(spent)} i ${last ? 'sidste' : 'denne'} uge ifølge kvitteringerne.${budget ? (left >= 0 ? ` Der er ${formatKr(left)} tilbage af budgettet på ${formatKr(budget)}.` : ` Det er ${formatKr(-left)} over budgettet på ${formatKr(budget)}.`) : ''}`,
      link: toBudget,
      ask: ['Hvad koster ugens madplan?', 'Hvor meget har vi brugt i denne måned?'],
    }
  }
  if (/budget/.test(q) || (/kost|pris/.test(q) && /uge|madplan/.test(q))) {
    const next = /næste uge/.test(q)
    const s = summarizeWeek(recipes, plan, next ? nextWeek : week, settings.defaultServings)
    const diff = budget - s.cost
    return {
      text: `${/kost|pris/.test(q) || !budget ? '' : `Budgettet er ${formatKr(budget)} om ugen. `}${next ? 'Næste uges' : 'Ugens'} madplan koster ca. ${formatKr(s.cost)}.${budget ? (diff >= 0 ? ` Det er ${formatKr(diff)} under budgettet på ${formatKr(budget)}.` : ` Det er ${formatKr(-diff)} over budgettet på ${formatKr(budget)}.`) : ''}${s.saved > 1 ? ` Tilbud sparer jer ca. ${formatKr(s.saved)}.` : ''}`,
      link: toBudget,
      ask: ['Hvad er ugens dyreste ret?'],
    }
  }

  // ---------- Indkøb ----------
  const per = { kg: 'kg', l: 'l', stk: 'stk.', pak: 'pakke' } as const
  const kr = (n: number) => n.toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  if (/(hvor|hvilken butik).*(bedst|billigst).*(handle|købe ind)|bedste butik|billigste butik/.test(q)) {
    const [best, ...rest] = rankStores(shopping, settings.stores, offers.matched)
    if (!best) return { text: open.length ? 'Ingen af jeres butikker har tilbud nok på det, der står på listen, til at det gør en forskel.' : 'Indkøbslisten er tom, så der er ikke noget at sammenligne endnu.', link: { label: 'Se indkøbslisten', hash: 'indkob' } }
    return {
      text: `Det er bedst hos ${chainName(best.chain)} lige nu. I sparer ca. ${formatKr(best.saved)} på ${list(best.names.slice(0, 3).map(lower))}${best.names.length > 3 ? ' og mere' : ''}.`,
      rows: rest.map((r) => ({ label: chainName(r.chain), value: `spar ca. ${formatKr(r.saved)}` })),
      link: { label: 'Se indkøbslisten', hash: 'indkob' },
    }
  }
  if (/tilbud|nedsat|hvad koster|hvor (billig|dyr)|billigst/.test(q)) {
    const thing = q.replace(/^.*(tilbud på|hvad koster|nedsat|billigst)\s*/, '').replace(/^(er|der|på|en|et|noget|den|det) /, '').replace(/ (på tilbud|nu|i denne uge|lige nu)$/, '').replace(/^er (.*) på tilbud$/, '$1').trim()
    const term = /^(?:er|har i|har vi) (.+?) (?:på tilbud|nedsat)/.exec(q)?.[1] ?? (/tilbud på|hvad koster/.test(q) ? thing : '')
    if (term) {
      const o = offerFor(term)
      if (o) return { text: `${cap(term)} er på tilbud${o.store ? ` hos ${o.store}` : ''} til ${kr(o.price)} kr. pr. ${per[o.per]}${o.normal ? `. Normalt ca. ${Math.round(o.normal)} kr.` : '.'}`, link: { label: 'Se ugens tilbud', hash: 'indkob/tilbud' } }
      const key = keyFor(term)
      const unit = (['kg', 'l', 'stk', 'pak'] as const).find((u) => key && normalUnitPrice(key, u))
      return { text: `${cap(term)} er ikke på tilbud i jeres butikker lige nu.${key && unit ? ` Normalt koster det ca. ${kr(normalUnitPrice(key, unit)!)} kr. pr. ${per[unit]}.` : ''}`, link: { label: 'Se ugens tilbud', hash: 'indkob/tilbud' } }
    }
    const seen = new Set<string>()
    const best = offers.best.filter((o) => !seen.has(o.key) && seen.add(o.key)).slice(0, 5)
    if (!best.length) return { text: 'Jeg har ingen gode tilbud fra jeres butikker lige nu.', link: { label: 'Se ugens tilbud', hash: 'indkob/tilbud' } }
    return { text: 'Det her er mest nedsat i jeres butikker:', rows: best.map((o) => ({ label: cap(o.key), value: `${kr(o.unitPrice!.value)} kr./${per[o.unitPrice!.per]} hos ${chainName(o.chain)}` })), link: { label: 'Se alle tilbud', hash: 'indkob/tilbud' }, ask: ['Hvor er det bedst at handle?'] }
  }
  if (/hvornår.*(handle|købe ind)|indkøbsdag/.test(q)) {
    const trip = nextTrip(settings.shopDays, now)
    return trip && hasShopDays(settings.shopDays)
      ? { text: `Næste indkøb er ${lower(dayLabel(trip.day))}. Turen skal række til ${plural(trip.covers.length, 'aftensmad', 'aftener')}, og der står ${plural(open.length, 'vare', 'varer')} på listen.`, link: { label: 'Se indkøbslisten', hash: 'indkob' } }
      : { text: 'I har ikke valgt faste indkøbsdage endnu.', link: { label: 'Vælg indkøbsdage', hash: 'indkob/indstillinger' } }
  }
  if (/hvad har vi (i|derhjemme|hjemme)/.test(q)) {
    const place = /fryser/.test(q) ? 'fryser' : /skabet/.test(q) && !/køle/.test(q) ? 'skab' : 'køl'
    const words = place === 'fryser' ? (settings.freezer ?? []).map((f) => f.line) : place === 'skab' ? cupboardOf(settings) : fridgeOf(settings)
    const name = place === 'fryser' ? 'fryseren' : place === 'skab' ? 'skabet' : 'køleskabet'
    return { text: words.length ? `I ${name} har I ${list(words.map(lower))}.` : `Der står ikke noget i ${name} endnu.`, link: { label: 'Se Derhjemme', hash: place === 'fryser' ? 'indkob/fryser' : 'indkob/koel' }, ask: ['Hvad kan vi lave med det, vi har?'] }
  }
  const have = /^(?:har|er) (?:vi|der) (?:noget |mere |flere |nok )?(.+?)(?: derhjemme| hjemme| tilbage| i (?:køleskabet|fryseren|skabet))?$/.exec(q)
  if (have && !/planlagt|madplan/.test(q)) {
    const w = have[1]
    const onList = open.find((i) => ingredientHas(i.name, w))
    const where = homeOf(settings).some((x) => ingredientHas(x, w)) ? 'køl' : (settings.freezer ?? []).some((f) => ingredientHas(f.line, w)) ? 'fryser' : atHome(w, homeOf(settings), settings.freezer)
    const staple = foodStaples(settings).some((x) => ingredientHas(stapleName(x.line), w)) || inPantry(w, settings.pantry ?? DEFAULT_PANTRY)
    const text = onList
      ? `${cap(w)} står på indkøbslisten, så det mangler I nok.`
      : where
        ? `Ja, ${w} står ${where === 'fryser' ? 'i fryseren' : 'under Derhjemme'}.`
        : staple
          ? `${cap(w)} er en af jeres basisvarer og står ikke på indkøbslisten, så det burde I have.`
          : `${cap(w)} står hverken under Derhjemme eller på indkøbslisten.`
    return { text, link: { label: onList ? 'Se indkøbslisten' : 'Se Derhjemme', hash: onList ? 'indkob' : where === 'fryser' ? 'indkob/fryser' : 'indkob/koel' }, ask: !onList && !where && !staple ? [`Skriv ${w} på listen`] : undefined }
  }
  if (/mangler|indkøbsliste|på listen|skal vi (købe|handle)|købe ind/.test(q)) {
    if (!open.length) return { text: shopping.length ? 'Alt på listen er krydset af.' : 'Indkøbslisten er tom.', link: { label: 'Åbn Indkøb', hash: 'indkob' } }
    return {
      text: `Der mangler ${plural(open.length, 'vare', 'varer')} på indkøbslisten.`,
      rows: open.slice(0, 6).map((i) => ({ label: cap(i.name), value: formatBuyAmount(i.amount, i.unit, i.name) || undefined })),
      link: { label: open.length > 6 ? `Se alle ${open.length} varer` : 'Se indkøbslisten', hash: 'indkob' },
      ask: ['Hvor er det bedst at handle?'],
    }
  }

  // ---------- Forberedelse ----------
  if (/tø(s|es)?\b|optø|tages? op|fryseren|forbered|klargør|dagen før|i blød/.test(q)) {
    const k = toKey(dayIn(q, now) ?? addDays(now, 1))
    const r = recipeOf(plan[k]?.recipeId)
    if (!r) return { text: `Der er ingen ret på madplanen ${lower(dayLabel(k))}, så der er ikke noget at forberede.`, link: { label: 'Åbn Kalender', hash: 'kalender' } }
    const ahead = prepAhead(r)
    const frozen = toThaw(r, settings.freezer)
    const thaw = frozen.length
      ? `Tag det her op af fryseren aftenen før: ${frozen.join(', ')}.`
      : needsThawing(r)
        ? 'Kød eller fisk til retten står ikke på jeres liste over fryseren, så der er ikke noget at tage op.'
        : ''
    const parts = [thaw, ahead ?? ''].filter(Boolean)
    return { text: parts.length ? `${parts.join(' ')}` : `Nej, retten ${lower(dayLabel(k))} kan laves samme dag.`, dishes: [dishOn(k)!] }
  }

  // ---------- Opskrifter ----------
  const term = q
    .replace(/,/g, ' ')
    .split(' ')
    .filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w) && !WEEKDAYS.some(([re]) => re.test(w)))
  const dishes = recipes.filter((r) => !isLeftoverDish(r))
  const cuisine = term.map((w) => dishes.find((r) => r.cuisine.toLowerCase().replace(/(sk|n)$/, '$1') === w.replace(/e$/, ''))?.cuisine).find(Boolean)
  const words = term.filter((w) => !cuisine || w.replace(/e$/, '') !== cuisine.toLowerCase())
  const known = words.filter((w) => dishes.some((r) => r.title.toLowerCase().split(/[\s,()]+/).some((t) => t.startsWith(w)) || r.ingredients.some((i) => !i.leftover && ingredientHas(i.name, w))))
  // "hakket oksekød" er én ting, når ordene står ved siden af hinanden i spørgsmålet
  const things = known.reduce<string[]>((out, w) => (out.length && q.includes(`${out[out.length - 1]} ${w}`) ? [...out.slice(0, -1), `${out[out.length - 1]} ${w}`] : [...out, w]), [])
  const minutes = Number(/(\d+)\s*min/.exec(q)?.[1]) || (/under en (halv )?time/.exec(q) ? (/halv/.test(q) ? 30 : 60) : /hurtig/.test(q) ? 30 : 0)
  const type = TYPES.find(([re]) => re.test(q))
  const cooking = /lave|laver|lav |opskrift|retter|\bret\b|ide|idé|forslag|foreslå|inspiration|lyst til|kog|bruge/.test(q)

  // "Hvornår skal vi have laks?" slår op i madplanen
  if (/^(hvornår|hvilken dag|skal vi (have|spise)|får vi)/.test(q) || /sidst/.test(q)) {
    const past = /sidst|fik|spiste|havde/.test(q)
    const about = known.filter((w) => !['sidst', 'fik', 'spiste', 'havde'].includes(w))
    const fits = (r: Recipe) => (about.length ? about.every((w) => r.title.toLowerCase().includes(w) || r.ingredients.some((i) => ingredientHas(i.name, w))) || (!!type && fitsTheme(r, type[1])) : type ? fitsTheme(r, type[1]) : cuisine ? r.cuisine === cuisine : false)
    if (about.length || type || cuisine) {
      const keys = Object.keys(plan).filter((k) => (past ? k < today : k >= today)).sort()
      const hits = (past ? keys.reverse() : keys).filter((k) => {
        const r = recipeOf(plan[k].recipeId)
        return !!r && fits(r)
      })
      const what = type && type[1] === 'fisk' ? 'fisk' : list(about) || (cuisine ?? '').toLowerCase()
      return hits.length
        ? { text: `${past ? 'Sidst var' : 'Det bliver'} ${lower(dayLabel(hits[0]))}.`, dishes: hits.slice(0, past ? 1 : 3).map((k) => dishOn(k)!) }
        : { text: past ? `Jeg kan ikke finde ${what} på de madplaner, der er gemt.` : `Der er ikke ${what} på madplanen de næste dage.`, ask: past || !what ? undefined : [`Hvad kan jeg lave med ${what}?`] }
    }
  }

  const homeWords = [...new Set([...homeOf(settings), ...(settings.freezer ?? []).map((f) => freezerTerm(f.line)).filter(Boolean)])]
  if (/(det|hvad),? (vi|jeg) (allerede )?har|med rester|bruge? (det )?op|brugt op/.test(q) && !known.filter((w) => w !== 'op' && w !== 'rester').length) {
    if (!homeWords.length) return { text: 'I har ikke skrevet noget under Derhjemme endnu. Skriv, hvad der ligger i køleskab, fryser og skab, så finder jeg retter til det.', link: { label: 'Åbn Derhjemme', hash: 'indkob/koel' } }
    const listed = new Set(open.map((i) => i.name.toLowerCase()))
    const stock = foodStaples(settings).map((x) => stapleName(x.line)).filter((n) => !listed.has(n))
    const hits = homeHits(recipes, homeWords, stock, settings.pantry ?? DEFAULT_PANTRY, suitable)
    return {
      text: `Jeg har kigget i køleskab, fryser og skab. Her skal I købe mindst:`,
      dishes: hits.slice(0, 8).map((h) => ({ id: h.recipe.id, note: h.missing.length ? `Mangler ${h.missing.length}: ${h.missing.slice(0, 3).join(', ')}${h.missing.length > 3 ? ' …' : ''}` : 'I har det hele' })),
      link: { label: 'Se Derhjemme', hash: 'indkob/koel' },
    }
  }

  const season = /sæson/.test(q)
  if (season && !known.length && !cooking) {
    return { text: `I ${monthNamesLong[month - 1]} er det blandt andet ${list(inSeasonNow(month).slice(0, 8))}.`, link: { label: 'Se Sæson', hash: 'opskrifter/saeson' }, ask: ['Retter med det, der er i sæson'] }
  }

  // Råd om sundhed og madsikkerhed står ikke i appens data, så det gætter Haps ikke på
  if (/^(er det|kan man|må (man|jeg|vi|børn|gravide))|farlig|giftig|syg\b/.test(q)) return { text: 'Det ved jeg ikke nok om til at svare på. Spørg hellere Fødevarestyrelsen.', ask: HAPS_ASK[tab].slice(0, 2), unknown: true }
  if (/kalorie|næring|protein i|hvor lang tid|hvor længe/.test(q) && known.length) {
    const about = dishes.filter((r) => known.every((w) => r.title.toLowerCase().includes(w)))
    if (about.length) return { text: 'Det står på opskriften. Tryk på retten:', dishes: about.slice(0, 8).map((r) => ({ id: r.id })) }
  }

  const day = dayIn(q, now)
  const asksPlan = /hvad (fik|spiste) vi|hvad (skal|får|har) (vi|jeg|i)\b.*(have|spise|aften|dag|uge|morgen|mad)|hvad (skal|får) vi|hvad står der|madplan|aftensmad|hvad (er der|er) (til|for)/.test(q) && !/lave med|opskrift|forslag|foreslå/.test(q)
  if (asksPlan && !known.length && (/^hvad/.test(q) || !(minutes || type))) {
    if (/næste uge/.test(q)) return planOf(nextWeek, 'i næste uge', 'naesteuge')
    if (/uge/.test(q)) return planOf(week.filter((k) => k >= today), 'resten af ugen')
    const k = toKey(day ?? now)
    const meal = plan[k]
    const r = recipeOf(meal?.recipeId)
    const when = k === today ? 'I aften' : cap(lower(dayLabel(k)))
    if (r) {
      const min = cookMinutes(r, recipes, (ing) => leftoverCovered(ing, k, plan, byId))
      const trouble = recipeConflicts(r, [...people, ...(settings.friends ?? [])], meal.eaters)
      return {
        text: `${when} står der ${r.title}. Det tager ca. ${min} minutter${k >= today ? ` og koster ca. ${formatKr(costOn(k))} for jer alle` : ''}.${trouble.length ? ` Vær opmærksom på ${lower(trouble[0].reason)} til ${trouble[0].person}.` : ''}`,
        dishes: [dishOn(k)!],
        ask: k === today ? ['Hvad skal vi have i morgen?', 'Skal noget forberedes til i morgen?'] : undefined,
      }
    }
    if (meal?.note) return { text: `${when} står der "${meal.note}", så der er ingen madlavning.`, link: { label: 'Se det i Kalender', hash: 'kalender' } }
    if (k < today) return { text: `Der er ikke gemt noget på madplanen ${lower(when)}.`, link: { label: 'Åbn Kalender', hash: 'kalender' } }
    return { text: `Der er ikke noget på madplanen ${lower(when)} endnu.`, link: { label: 'Åbn Kalender', hash: 'kalender' }, ask: ['Hvad kan vi lave med det, vi har?', 'Noget nemt under 30 minutter'] }
  }

  const unknownWords = words.filter((w) => !known.includes(w))
  // Flere ukendte ord end kendte, og ikke et spørgsmål om at lave mad: så er det noget andet, de spørger om
  const offTopic = !cooking && unknownWords.length > known.length
  if (!offTopic && (known.length || cuisine || type || minutes || (cooking && !unknownWords.length) || season)) {
    const inTitle = (r: Recipe) => known.filter((w) => r.title.toLowerCase().split(/[\s,()]+/).some((t) => t.startsWith(w))).length
    const uses = (r: Recipe, w: string) => ingredientHas(r.title, w) || r.ingredients.some((i) => !i.leftover && ingredientHas(i.name, w))
    // Kylling og svin skal være selve kødet, ikke en bouillon
    const meat = known.find((w) => /^(kylling|okse|svin|lam)$/.test(w)) as ThemeId | undefined
    const fits = dishes.filter(
      (r) =>
        suitable(r) &&
        known.every((w) => (w === meat ? proteinOf(r) === w : uses(r, w))) &&
        (!cuisine || r.cuisine === cuisine) &&
        (!type || fitsTheme(r, type[1], cookMinutes(r, recipes), recipes)) &&
        (!minutes || cookMinutes(r, recipes) <= minutes) &&
        (!season || seasonInfo(r, month).score > 0.3) &&
        !seasonInfo(r, month).offSeasonDish,
    )
    const planned = new Set(Object.entries(plan).filter(([k]) => k >= today).map(([, m]) => m.recipeId))
    const score = (r: Recipe) =>
      inTitle(r) * 4 + (isFavorite(r, settings.ratings) ? 3 : 0) + (averageRating(settings.ratings, r.id) === 1 ? -6 : 0) + seasonInfo(r, month).score * 1.5 + (recipeCost(r).onOffer.length ? 1 : 0) - (planned.has(r.id) ? 3 : 0) - mealCost(r, 1) / 40
    const seen = new Set<string>()
    const best = fits
      .filter((r) => !seen.has(r.title.toLowerCase()) && seen.add(r.title.toLowerCase()))
      .map((r) => ({ r, s: score(r) }))
      .sort((a, b) => b.s - a.s || a.r.title.localeCompare(b.r.title, 'da'))
    const crit = [things.length ? `med ${list(things)}` : '', cuisine ? (/sk$/.test(cuisine) ? `fra det ${cuisine.toLowerCase()}e køkken` : `fra køkkenet ${cuisine}`) : '', type && !known.some((w) => type[0].test(w)) ? type[2] : '', minutes ? `på højst ${minutes} minutter` : '', season ? 'med råvarer i sæson' : ''].filter(Boolean).join(' ')
    const skipped = unknownWords.length && known.length ? ` Jeg fandt ikke noget om ${list(unknownWords)}.` : ''
    if (!best.length) return { text: `Jeg fandt ingen retter ${crit}, der passer til jer.${skipped}`.replace(' ,', ','), link: { label: 'Søg i Opskrifter', hash: 'opskrifter' }, ask: things.length > 1 ? things.map((w) => `Hvad kan jeg lave med ${w}?`) : undefined }
    return {
      text: `Jeg fandt ${plural(best.length, 'ret', 'retter')}${crit ? ` ${crit}` : ', der passer til jer'}.${skipped}${best.length > 3 ? ' Her er dem, der passer bedst:' : ''}`,
      dishes: best.slice(0, 12).map(({ r }) => ({ id: r.id, note: isFavorite(r, settings.ratings) ? 'En af jeres favoritter' : recipeCost(r).onOffer.length ? `${cap(recipeCost(r).onOffer[0])} er på tilbud` : undefined })),
      link: { label: 'Søg videre i Opskrifter', hash: 'opskrifter' },
    }
  }

  return { text: 'Det kan jeg ikke svare på endnu. Jeg kan slå op i madplan, opskrifter, indkøb, budget og profil. Prøv fx:', ask: HAPS_ASK[tab], unknown: true }
}
