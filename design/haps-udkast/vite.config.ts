/** Bygger udkastet: den rigtige app med eksempeldata, uden konto, net og service worker. Kør design/haps-udkast/byg.sh */
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const change: [string, string, string][] = [
  ['src/sync/client.ts', 'url && key ?', 'false ?'],
  // Wallet findes kun i Android-appen. Her vises et opdigtet køb, der venter på svar
  ['src/components/WalletCard.tsx', 'if (!isNativeApp() || waiting.length === 0)', 'if (waiting.length === 0)'],
  ['src/lib/walletNative.ts', 'let waiting: WalletPayment[] = []', "let waiting: WalletPayment[] = [{ id: 'eks', merchant: 'Kiosken', amount: 64, time: Date.now() - 7.2e6, raw: '' }]"],
  ['src/lib/walletNative.ts', '  await Wallet.remove({ ids: [p.id] })\n', ''],
]
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: false,
  plugins: [
    {
      name: 'udkast',
      enforce: 'pre',
      transform(code, id) {
        let out = code
        for (const [file, from, to] of change) {
          if (!id.endsWith(file)) continue
          if (!out.includes(from)) throw new Error(`Udkastet passer ikke længere til ${file}`)
          out = out.replace(from, to)
        }
        return out === code ? undefined : out
      },
    },
    react(),
  ],
  build: {
    outDir: 'ud',
    emptyOutDir: true,
    assetsInlineLimit: 1e8,
    cssCodeSplit: false,
    lib: { entry: 'main.ts', formats: ['iife'], name: 'Udkast', fileName: () => 'app.js', cssFileName: 'app' },
  },
  define: { 'process.env.NODE_ENV': '"production"' },
})
