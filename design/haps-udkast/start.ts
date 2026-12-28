/** Kører før appen: eksempeldata i stedet for husstandens, og billederne fra billeder.js */
import { aendringer, eksempel } from './eksempel'
import tilbud from './tilbud.json'

try {
  localStorage.getItem('x')
} catch {
  // Browseren tillader ikke lagring her: husk kun, til siden lukkes
  const m = new Map<string, string>()
  const mem = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 }
  Object.defineProperty(window, 'localStorage', { value: mem })
  Object.defineProperty(window, 'sessionStorage', { value: mem })
}
// Forfra, hver gang udkastet åbnes
for (const k of ['hapzer:haps-laest', 'hapzer:outbox:v1']) localStorage.removeItem(k)
localStorage.setItem('hapzer:data:v1', JSON.stringify(eksempel()))
localStorage.setItem('hapzer:haps-aendringer', JSON.stringify(aendringer))
localStorage.setItem('hapzer:autooffers:v1', JSON.stringify({ file: { fetchedAt: new Date().toISOString(), offers: tilbud, chains: {} }, loadedAt: Date.now() }))

declare global {
  interface Window {
    BILLEDER?: Record<string, string>
    billederKlar?: () => void
  }
}
const waiting = new Set<HTMLImageElement>()
const pic = (src: string) => /((?:recipe-photos|ingredients|equipment|notes|staples|themes)\/[^/]+\.webp|ude-at-spise\.svg)$/.exec(src)?.[1]
const set = Element.prototype.setAttribute
Element.prototype.setAttribute = function (name: string, value: string) {
  const p = name === 'src' && this instanceof HTMLImageElement ? pic(String(value)) : undefined
  // Allerede byttet ud: React læser src og sætter den igen
  if (!p) return set.call(this, name, value)
  if (window.BILLEDER) return set.call(this, name, window.BILLEDER[p] ?? value)
  ;(this as HTMLImageElement).dataset.pic = p
  waiting.add(this as HTMLImageElement)
}
// React sætter også src direkte på billedet
const own = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!
Object.defineProperty(HTMLImageElement.prototype, 'src', { ...own, set(this: HTMLImageElement, v: string) { this.setAttribute('src', v) } })
window.billederKlar = () => {
  waiting.forEach((i) => set.call(i, 'src', window.BILLEDER?.[i.dataset.pic!] ?? ''))
  waiting.clear()
}
if (window.BILLEDER) window.billederKlar()
// Knapperne Lyst og Mørkt ved siden af telefonen. Uden dem følger udkastet enhedens eget tema
const DARK = '(prefers-color-scheme: dark)'
let theme: 'light' | 'dark' | undefined
const media = () => (theme ? (theme === 'dark' ? 'all' : 'not all') : DARK)
const darkRules: CSSMediaRule[] = []
const paint = () => {
  if (!darkRules.length)
    for (const s of document.styleSheets) for (const r of s.cssRules) if (r instanceof CSSMediaRule && /prefers-color-scheme:\s*dark/.test(r.media.mediaText)) darkRules.push(r)
  darkRules.forEach((r) => (r.media.mediaText = media()))
  document.querySelectorAll('picture source').forEach((s) => set.call(s, 'media', media()))
}
new MutationObserver(() => theme && document.querySelectorAll('picture source').forEach((s) => s.getAttribute('media') !== media() && set.call(s, 'media', media()))).observe(document, { childList: true, subtree: true })

// Telefonrammen fortæller, hvor høj statuslinjen er
window.addEventListener('message', (e) => {
  const { top, tema } = (e.data ?? {}) as { top?: unknown; tema?: unknown }
  if (tema === 'light' || tema === 'dark') {
    theme = tema
    paint()
  }
  if (typeof top === 'number') document.documentElement.style.setProperty('--udkast-top', `${top}px`)
})
