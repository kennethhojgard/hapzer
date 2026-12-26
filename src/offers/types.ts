/** Et tilbud, uanset hvor det kommer fra */
export interface RawOffer {
  id: string
  title: string
  description?: string
  price: number
  /** Førpris, hvis den kendes */
  before?: number
  /** Kæde-id fra chains.ts, eller et frit butiksnavn */
  chain?: string
  /** YYYY-MM-DD */
  validFrom?: string
  validTo?: string
  image?: string
  /** Link til varen hos kæden */
  url?: string
  /** Pris pr. kg, l eller stk, hvis den kan regnes ud */
  unitPrice?: { value: number; per: 'kg' | 'l' | 'stk' | 'pak' }
}
