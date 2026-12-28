import { useDark } from '../lib/theme'
import hoved from '../assets/haps/hoved.svg'
import hovedMoerk from '../assets/haps/hoved-moerk.svg'
import vink from '../assets/haps/haps-vink.svg'
import vinkMoerk from '../assets/haps/haps-vink-moerk.svg'
import sover from '../assets/haps/haps-sover.svg'
import soverMoerk from '../assets/haps/haps-sover-moerk.svg'

const art = { hoved: [hoved, hovedMoerk], vink: [vink, vinkMoerk], sover: [sover, soverMoerk] } as const

/** Haps følger lyst og mørkt tema */
export function HapsArt({ pose, className }: { pose: keyof typeof art; className?: string }) {
  const dark = useDark()
  return (
    <picture className={className}>
      <img src={art[pose][dark ? 1 : 0]} alt="" />
    </picture>
  )
}
