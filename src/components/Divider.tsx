import type { ReactNode } from 'react'

/** Titel med linje: når en lang side har flere emner. `action` er fx en info-knap for enden af linjen */
export const Divider = ({ title, action }: { title: string; action?: ReactNode }) => (
  <div className="divider">
    <h3>{title}</h3>
    {action}
  </div>
)

/** Bid-linjen med biddet fra logoet. Højst én gang på en side, hvor noget slutter, og noget nyt begynder */
export const BiteDivider = () => (
  <div className="divider bid" role="separator">
    <svg viewBox="0 0 60 24" aria-hidden="true">
      <path d="M0 12H6A9 9 0 0 0 22 16A9 9 0 0 0 38 16A9 9 0 0 0 54 12H60" />
    </svg>
  </div>
)
