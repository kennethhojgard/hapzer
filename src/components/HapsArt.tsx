import hoved from '../assets/haps/hoved.svg'
import hovedMoerk from '../assets/haps/hoved-moerk.svg'
import vink from '../assets/haps/haps-vink.svg'
import vinkMoerk from '../assets/haps/haps-vink-moerk.svg'
import sover from '../assets/haps/haps-sover.svg'
import soverMoerk from '../assets/haps/haps-sover-moerk.svg'

const art = { hoved: [hoved, hovedMoerk], vink: [vink, vinkMoerk], sover: [sover, soverMoerk] } as const

/** Haps følger lyst og mørkt tema. fixed = altid den lyse udgave (på de cremefarvede bannerknapper) */
export function HapsArt({ pose, className, fixed }: { pose: keyof typeof art; className?: string; fixed?: boolean }) {
  return (
    <picture className={className}>
      {!fixed && <source srcSet={art[pose][1]} media="(prefers-color-scheme: dark)" />}
      <img src={art[pose][0]} alt="" />
    </picture>
  )
}
