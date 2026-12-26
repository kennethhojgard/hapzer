/** Danske dagligvarekæder, til at vælge butik ved et tilbud */
export const chains = [
  { id: 'netto', name: 'Netto' },
  { id: 'rema1000', name: 'Rema 1000' },
  { id: 'lidl', name: 'Lidl' },
  { id: 'foetex', name: 'Føtex' },
  { id: 'bilka', name: 'Bilka' },
  { id: '365discount', name: 'Coop 365' },
  { id: 'loevbjerg', name: 'Løvbjerg' },
  { id: 'meny', name: 'Meny' },
  { id: 'superbrugsen', name: 'SuperBrugsen' },
  { id: 'kvickly', name: 'Kvickly' },
  { id: 'brugsen', name: 'Dagli’Brugsen' },
  { id: 'spar', name: 'Spar' },
  { id: 'abc-lavpris', name: 'ABC Lavpris' },
  { id: 'min-koebmand', name: 'Min Købmand' },
]

export const chainName = (id?: string) => (id ? (chains.find((c) => c.id === id)?.name ?? onlineShopName(id) ?? id) : '')

/** Nethandler med dagligvarer, som husstanden kan vælge under Mine butikker */
export const onlineShops = [
  { id: 'nemlig', name: 'Nemlig.com' },
  { id: 'bilkatogo', name: 'Bilka To Go' },
  { id: 'rema1000-online', name: 'Rema 1000 online' },
  { id: 'pandasia', name: 'Pandasia (asiatisk)' },
]

/** Kæder hvor vi kan hente madspild-tilbud (Salling Group) */
export const foodWasteChains = ['netto', 'foetex', 'bilka']

const onlineShopName = (id: string) => onlineShops.find((s) => s.id === id)?.name

/** Kæde-id'erne for tilbud: butikker og nethandler. Rema 1000 online har samme tilbud som butikkerne */
export const storeChains = (stores?: { physical?: string[]; online?: string[] }) => [
  ...new Set([...(stores?.physical ?? []), ...(stores?.online ?? []).map((o) => (o === 'rema1000-online' ? 'rema1000' : o))]),
]
