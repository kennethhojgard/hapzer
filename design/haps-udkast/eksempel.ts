/**
 * Eksempeldata til udkastet af "Spørg Haps". Alt er opdigtet: ingen rigtige navne eller køb.
 * Datoerne regnes ud fra i dag, så udkastet altid ligner en almindelig uge.
 */
import { addDays, toKey } from '../../src/lib/dates'
import type { AppData } from '../../src/types'

const now = new Date()
const day = (n: number) => toKey(addDays(now, n))
const md = (n: number, year: number) => `${year}-${day(n).slice(5)}`

export const eksempel = (): AppData => ({
  version: 1,
  recipes: [],
  plan: {},
  shopping: [
    ['Mælk', 2, 'l', 'mejeri'], ['Smør', 1, 'pk', 'mejeri'], ['Hakket oksekød', 500, 'g', 'koed-fisk'], ['Gulerødder', 1, 'kg', 'frugt-groent'], ['Løg', 3, 'stk', 'frugt-groent'], ['Æg', 10, 'stk', 'mejeri'], ['Rugbrød', 1, 'stk', 'broed'],
  ].map(([name, amount, unit, aisle], i) => ({ id: `v${i}`, name, amount, unit, aisle, checked: false, source: 'manual' })) as AppData['shopping'],
  settings: {
    householdName: 'Eksempelhjemmet',
    defaultServings: 4,
    members: [],
    people: [
      { id: 'p1', name: 'Anna', birthDate: md(200, 1986), sex: 'k', activity: 'normal' },
      { id: 'p2', name: 'Bo', birthDate: md(90, 1984), sex: 'm', activity: 'normal', dislikes: ['oliven'] },
      { id: 'p3', name: 'Clara', birthDate: md(17, 2016), sex: 'k', activity: 'normal', allergens: ['jordnoedder'] },
    ],
    planPrefs: { weeklyBudget: 700, fishDays: 2, veggieDays: 2, maxRedMeatDays: 2 },
    shopDays: { days: [addDays(now, 1).getDay(), addDays(now, 4).getDay()], mode: 'butik' },
    stores: { physical: ['rema1000', 'lidl'], online: ['nemlig'] },
    fridge: ['fløde', 'broccoli', 'bacon', 'parmesan'],
    cupboard: ['pasta', 'ris', 'hakkede tomater', 'kokosmælk'],
    freezer: [{ line: '500 g kyllingebryst', added: day(-104) }, { line: '400 g rejer', added: day(-20) }],
    ratings: { 'hz-frikadeller': { Anna: 3, Bo: 3 }, 'hz-gnocchi-tomat': { Anna: 3 }, 'hz-ga-xao-sa-ot': { Bo: 3 } },
  },
  receipts: [
    { id: 'k1', date: day(0), store: 'Rema 1000', total: 186.5, items: [], source: 'manual', createdAt: Date.now() },
    { id: 'k2', date: day(-5), store: 'Lidl', total: 412, items: [], source: 'manual', createdAt: Date.now() },
    { id: 'k3', date: day(-9), store: 'Rema 1000', total: 538.25, items: [], source: 'manual', createdAt: Date.now() },
    { id: 'k4', date: day(-16), store: 'Lidl', total: 601, items: [], source: 'manual', createdAt: Date.now() },
  ],
})

export const aendringer = [
  { id: 'a1', icon: 'edit', title: 'Bo har byttet en ret', text: `Aftensmaden ${addDays(now, 2).toLocaleDateString('da-DK', { weekday: 'long' })} er en anden end før.`, hash: 'kalender' },
]
