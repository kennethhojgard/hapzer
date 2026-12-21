import { Icon } from './Icon'

/** Prisen i en gullig boks med et mønt-ikon, ligesom tiden og køkkenet */
export function PriceChip({ kr, perPerson, small, offer }: { kr: number; perPerson?: boolean; small?: boolean; offer?: boolean }) {
  return (
    <span className={`chip price-chip${small ? ' small' : ''}`} title={offer ? 'Noget er på tilbud' : undefined}>
      <Icon name="coin" size={small ? 14 : 16} /> {Math.round(kr).toLocaleString('da-DK')} kr.{perPerson && <span className="per">/pers.</span>}
      {offer && <span className="price-offer-dot" aria-label="på tilbud" />}
    </span>
  )
}
