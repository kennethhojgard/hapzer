import type { CapacitorConfig } from '@capacitor/cli'

// Android-udgaven af Hapzer. Appen henter altid den nyeste Hapzer fra app.hapzer.dk,
// så nye funktioner kommer uden at installere appen igen. Kun det, der er skrevet i Java
// (læsning af Wallet-notifikationer og widgetten) eller ligger i et plugin (påmindelser), kræver en ny app-fil.
const config: CapacitorConfig = {
  appId: 'dk.hapzer.app',
  appName: 'Hapzer',
  webDir: 'dist',
  server: {
    url: 'https://app.hapzer.dk/',
    androidScheme: 'https',
    // Den gamle adresse åbnes én gang for at hente enhedens indstillinger (src/move.ts). Alt andet åbnes i browseren
    allowNavigation: ['app.hapzer.dk', 'kennethhojgard.github.io'],
  },
  android: {
    backgroundColor: '#1f3d2b',
  },
  plugins: {
    // Påmindelser: H'et i statuslinjen (kun formen bruges) og den grønne farve
    LocalNotifications: { smallIcon: 'ic_stat_hapzer', iconColor: '#339551' },
  },
}

export default config
