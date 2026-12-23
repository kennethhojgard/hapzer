import { useMemo, useState } from 'react'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { useData, toggleShoppingItem } from '../store'
import { aisleOrder, cap, formatBuyAmount } from '../lib/ingredients'
import { getShopId, searchTerm, setShopId, shopById, shops, type ShopId } from '../lib/shops'

/**
 * "Handl online": går listen igennem vare for vare.
 * For hver vare åbnes butikkens søgning i en ny fane; når varen er lagt i
 * kurven hos butikken, trykker man "Lagt i kurv", og næste vare vises.
 */
const rank = (a: string) => {
  const i = (aisleOrder as string[]).indexOf(a)
  return i < 0 ? aisleOrder.length : i
}

export function ShopOnlineSheet({ onClose }: { onClose: () => void }) {
  const items = useData((d) => d.shopping)
  const [shopId, setShop] = useState<ShopId>(getShopId)
  const [skipped, setSkipped] = useState<string[]>([])
  const shop = shopById(shopId)

  const queue = useMemo(
    () =>
      items
        .filter((i) => !i.checked && !skipped.includes(i.id))
        .sort((x, y) => rank(x.aisle) - rank(y.aisle)),
    [items, skipped],
  )
  const total = items.length
  const inCart = items.filter((i) => i.checked).length
  const current = queue[0]

  const chooseShop = (id: ShopId) => {
    setShop(id)
    setShopId(id)
  }

  const open = (name: string) => {
    // Samme navngivne fane genbruges, så der ikke åbnes en ny fane for hver vare
    const w = window.open(shop.searchUrl(searchTerm(name)), 'hapzer-shop')
    if (w) w.opener = null
  }

  return (
    <Sheet title="Læg i kurv online" onClose={onClose}>
      <div className="segmented" role="tablist" aria-label="Vælg butik">
        {shops.map((s) => (
          <button key={s.id} className={s.id === shopId ? 'on' : ''} onClick={() => chooseShop(s.id)} role="tab" aria-selected={s.id === shopId}>
            {s.name}
          </button>
        ))}
      </div>

      <p className="subtle shop-help">
        Tryk “Find hos {shop.name}”. Butikken åbner med søgningen klar, og du lægger varen i kurven der. Kom tilbage hertil og tryk “Lagt i kurv”, så kommer næste vare.
      </p>

      {current ? (
        <div className="shop-step">
          <p className="eyebrow">
            Vare {inCart + 1} af {total}
          </p>
          <h3 className="shop-step-name">{cap(current.name)}</h3>
          {current.amount != null || current.unit ? <p className="subtle">Mængde: {formatBuyAmount(current.amount, current.unit, current.name)}</p> : null}

          <button className="btn primary full" onClick={() => open(current.name)}>
            <Icon name="sog" size={18} /> Find hos {shop.name}
          </button>
          <div className="action-row">
            <button className="btn secondary" onClick={() => toggleShoppingItem(current.id)}>
              <Icon name="check" size={18} /> Lagt i kurv
            </button>
            <button className="btn ghost" onClick={() => setSkipped((s) => [...s, current.id])}>
              Spring over
            </button>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <Icon name="check" size={40} />
          <p>
            {skipped.length
              ? `Færdig! ${skipped.length} ${skipped.length === 1 ? 'vare' : 'varer'} blev sprunget over og står stadig på listen.`
              : 'Alt er lagt i kurven. Gå til kassen hos butikken for at bestille.'}
          </p>
          {skipped.length > 0 && (
            <button className="btn ghost" onClick={() => setSkipped([])}>
              Gå de oversprungne igennem igen
            </button>
          )}
        </div>
      )}

      {queue.length > 1 && (
        <>
          <h3 className="shop-next-title">Næste varer</h3>
          <ul className="shop-next">
            {queue.slice(1).map((i) => (
              <li key={i.id}>
                <span>{cap(i.name)}</span>
                <button className="text-btn" onClick={() => open(i.name)}>
                  Find
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  )
}
