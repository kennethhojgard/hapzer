/**
 * Lys eller mørk udgave af appen. Valget gemmes på den enkelte telefon og deles ikke med husstanden.
 * CSS'en skrives stadig med @media (prefers-color-scheme: dark). vite.config.ts laver den om til
 * [data-theme='dark'] på <html>, som sættes her og, før siden tegnes, i index.html.
 */
import { useSyncExternalStore } from 'react'

export type ThemeChoice = 'auto' | 'lys' | 'moerk'

const KEY = 'hapzer:tema:v1'
const system = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

const read = (): ThemeChoice => {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'lys' || v === 'moerk' ? v : 'auto'
  } catch {
    return 'auto'
  }
}

let choice = read()
const isDark = () => choice === 'moerk' || (choice === 'auto' && system.matches)

const apply = () => {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'
  listeners.forEach((l) => l())
}
apply()
system.addEventListener('change', apply)

export function setThemeChoice(next: ThemeChoice) {
  choice = next
  try {
    if (next === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, next)
  } catch {
    /* uden lager gælder valget, til appen lukkes */
  }
  apply()
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useThemeChoice = () => useSyncExternalStore(subscribe, () => choice)
export const useDark = () => useSyncExternalStore(subscribe, isDark)
