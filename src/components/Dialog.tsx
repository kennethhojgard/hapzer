import { useEffect, useState } from 'react'

/**
 * Appens egne bekræftelses- og beskedbokse i stedet for browserens
 * confirm()/alert(), som viser "kennethhojgard.github.io siger".
 */
interface DialogReq {
  message: string
  ok: string
  cancel?: string
  danger?: boolean
  resolve: (ok: boolean) => void
}

let push: ((d: DialogReq) => void) | null = null
const queue: DialogReq[] = []

/** Spørg brugeren. Giver true ved OK */
export function askConfirm(message: string, opts: { ok?: string; cancel?: string; danger?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const d: DialogReq = { message, ok: opts.ok ?? 'OK', cancel: opts.cancel ?? 'Annuller', danger: opts.danger ?? true, resolve }
    if (push) push(d)
    else queue.push(d)
  })
}

/** Vis en besked med én knap */
export function showAlert(message: string): Promise<void> {
  return new Promise((resolve) => {
    const d: DialogReq = { message, ok: 'OK', resolve: () => resolve() }
    if (push) push(d)
    else queue.push(d)
  })
}

export function DialogHost() {
  const [list, setList] = useState<DialogReq[]>([])
  useEffect(() => {
    push = (d) => setList((l) => [...l, d])
    if (queue.length) setList((l) => [...l, ...queue.splice(0)])
    return () => {
      push = null
    }
  }, [])
  const cur = list[0]
  if (!cur) return null
  const close = (ok: boolean) => {
    cur.resolve(ok)
    setList((l) => l.slice(1))
  }
  return (
    <div className="dialog-backdrop" onClick={() => close(false)}>
      <div className="dialog" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <p>{cur.message}</p>
        <div className="dialog-actions">
          {cur.cancel && (
            <button className="btn ghost" onClick={() => close(false)}>
              {cur.cancel}
            </button>
          )}
          <button className={`btn ${cur.danger && cur.cancel ? 'danger-solid' : 'primary'}`} onClick={() => close(true)} autoFocus>
            {cur.ok}
          </button>
        </div>
      </div>
    </div>
  )
}
