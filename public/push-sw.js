/* Hapzer: modtag push-notifikationer. Indlæses i service workeren (se vite.config.ts). */
// Lyst eller mørkt ikon. En service worker kan ikke selv se telefonens tema, så appen gemmer det (se src/push/theme.ts)
async function notificationIcon(scope) {
  let dark = false
  try {
    const saved = await caches.match(scope + 'notifikation-tema')
    dark = !!saved && (await saved.text()) === 'moerk'
  } catch {
    /* uden gemt tema bruges det lyse */
  }
  return scope + (dark ? 'notifikation-moerk.png' : 'notifikation-lys.png')
}

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const scope = self.registration.scope
  event.waitUntil(
    notificationIcon(scope).then((icon) => self.registration.showNotification(data.title || 'Hapzer', {
      body: data.body || '',
      tag: data.tag,
      icon,
      // Android bruger kun formen (hvid på gennemsigtig) i statuslinjen
      badge: scope + 'notifikation-maerke.png',
      data: { url: data.url || scope },
    })),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Serveren sender en hel adresse. Kun stedet i appen (#…) bruges, så et tryk altid åbner den adresse, man er tilmeldt fra
  const scope = self.registration.scope
  const sent = (event.notification.data && event.notification.data.url) || scope
  const url = scope + new URL(sent, scope).hash
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
          c.navigate(url).catch(() => {})
          return c.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
