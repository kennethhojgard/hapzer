/** Gemmer telefonens lyse/mørke tema, så service workeren (public/push-sw.js) kan vælge det rigtige notifikationsikon. */
export function rememberNotificationTheme() {
  if (!('caches' in window)) return
  const dark = window.matchMedia('(prefers-color-scheme: dark)')
  const save = async () => {
    try {
      const cache = await caches.open('notifikation-tema')
      const url = new URL(`${import.meta.env.BASE_URL}notifikation-tema`, location.origin).href
      await cache.put(url, new Response(dark.matches ? 'moerk' : 'lys'))
    } catch {
      /* uden lager bruges det lyse ikon */
    }
  }
  void save()
  dark.addEventListener('change', () => void save())
}
