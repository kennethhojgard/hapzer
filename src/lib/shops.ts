/**
 * Netbutikker vi kan sende indkøbslisten videre til.
 * Hverken nemlig.com eller BilkaToGo har et offentligt API til kurven,
 * så vi åbner butikkens egen søgning for hver vare. Brugeren lægger selv
 * varen i kurven (med sit eget login hos butikken).
 */
export type ShopId = 'nemlig' | 'bilkatogo'

export interface Shop {
  id: ShopId
  name: string
  searchUrl: (query: string) => string
}

export const shops: Shop[] = [
  { id: 'nemlig', name: 'Nemlig.com', searchUrl: (q) => `https://www.nemlig.com/soeg?query=${encodeURIComponent(q)}` },
  { id: 'bilkatogo', name: 'Bilka To Go', searchUrl: (q) => `https://www.bilkatogo.dk/s/?query=${encodeURIComponent(q)}` },
]

const KEY = 'hapzer:shop'

/** Valgt butik gemmes kun på denne enhed */
export function getShopId(): ShopId {
  const v = localStorage.getItem(KEY)
  return v === 'bilkatogo' ? 'bilkatogo' : 'nemlig'
}

export function setShopId(id: ShopId) {
  localStorage.setItem(KEY, id)
}

export function shopById(id: ShopId): Shop {
  return shops.find((s) => s.id === id) ?? shops[0]
}

/** Søgeord til butikken: kun varens navn, uden mængde og parenteser */
export function searchTerm(name: string): string {
  return name.replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim()
}
