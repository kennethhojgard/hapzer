/**
 * Bygger udkastet af appen til claude.ai. Se udkast/README.md.
 *
 *   node udkast/byg.mjs                          "Appen nu" (origin/main)
 *   node udkast/byg.mjs --pr 412 --titel "…" --kig "…" --start "#budget"
 *                                                "Appen nu" og PR'en, bygget af mappen, du står i
 *   --udgaver <fil>   udgaver.json fra det udkast, der ligger på claude.ai nu
 *   --rod <mappe>     byg PR'en af en anden mappe end denne
 *   --billeder        pak alle appens billeder igen (kun første gang, eller når der er mange nye)
 *
 * Skriver til udkast/ud/ og en liste over filerne i udkast/ud/udgiv.json.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { parseArgs } from 'node:util'

const her = import.meta.dirname
const repo = path.resolve(her, '..')
const { values: valg } = parseArgs({
  options: {
    pr: { type: 'string' },
    titel: { type: 'string' },
    kig: { type: 'string' },
    start: { type: 'string', default: '#kalender' },
    udgaver: { type: 'string' },
    rod: { type: 'string', default: repo },
    billeder: { type: 'boolean', default: false },
  },
})
if (valg.pr && (!/^\d+$/.test(valg.pr) || !valg.titel || !valg.kig)) throw new Error('--pr skal være et nummer og have både --titel og --kig')
if (!valg.udgaver && !valg.billeder) throw new Error('Giv --udgaver med udgaver.json fra udkastet på claude.ai, ellers forsvinder de andre PR\'er fra listen')

const ud = path.join(her, 'ud')
fs.rmSync(ud, { recursive: true, force: true })
fs.mkdirSync(ud, { recursive: true })
const skriv = (p, s) => {
  fs.mkdirSync(path.dirname(path.join(ud, p)), { recursive: true })
  fs.writeFileSync(path.join(ud, p), s)
}
const git = (rod, ...a) => execFileSync('git', a, { cwd: rod, encoding: 'utf8', maxBuffer: 1 << 28 }).trim()

git(repo, 'fetch', '-q', 'origin', 'main')
const mainCommit = git(repo, 'rev-parse', 'origin/main')
const gemt = valg.udgaver ? JSON.parse(fs.readFileSync(valg.udgaver, 'utf8')) : { udgaver: [] }
const billedCommit = valg.billeder ? mainCommit : gemt.billedCommit
if (!billedCommit) throw new Error('udgaver.json mangler billedCommit. Kør med --billeder')

/* ---------- Billederne i pakker ---------- */
// Antal pakker pr. mappe. Samme regel som pakkeNavn i start.js. Ændres tallene, skal alt udgives igen med --billeder
const PAKKER = { ingredients: 4, staples: 1, equipment: 1, themes: 1, notes: 1, 'recipe-photos': 14, andet: 1 }
const ER_BILLEDE = /\.(webp|png|svg)$/
const pakkeNavn = (sti) => {
  const mappe = sti.includes('/') ? sti.split('/')[0] : 'andet'
  if (!PAKKER[mappe]) return null
  let h = 0
  for (const c of sti) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return `${mappe}-${h % PAKKER[mappe]}`
}
let harConvert = true
/** Fotos af retter gøres mindre, så udkastet er hurtigt at åbne på telefonen */
const kode = (rod, sti) => {
  const fil = path.join(rod, 'public', sti)
  if (sti.startsWith('recipe-photos/') && harConvert)
    try {
      return execFileSync('convert', [fil, '-resize', '560x>', '-quality', '68', 'webp:-'], { maxBuffer: 1 << 26 }).toString('base64')
    } catch {
      harConvert = false
      console.log('ImageMagick (convert) mangler, så fotos lægges ind i fuld størrelse')
    }
  return fs.readFileSync(fil).toString('base64')
}

/* ---------- Byg én udgave ---------- */
const { build, loadConfigFromFile } = await import('vite')
const UDEN_LOGIN = 'export const supabase = null\nexport const syncConfigured = false\n'

async function byg(rod, id) {
  const { config } = await loadConfigFromFile({ command: 'build', mode: 'production' }, path.join(rod, 'vite.config.ts'), rod)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'udkast-'))
  await build({
    ...config,
    configFile: false,
    root: rod,
    base: './',
    logLevel: 'error',
    publicDir: false,
    plugins: [
      // Uden service worker, og uden forbindelse til den rigtige database
      ...config.plugins.flat(Infinity).filter((p) => p && !String(p.name).startsWith('vite-plugin-pwa')),
      { name: 'udkast-uden-login', enforce: 'pre', load: (f) => (f.split('?')[0].endsWith('/src/sync/client.ts') ? UDEN_LOGIN : null) },
    ],
    build: {
      outDir: tmp,
      emptyOutDir: true,
      // Flag, bannere og skrift ligger inde i filerne, så en udgave kun er fire filer
      assetsInlineLimit: 10_000_000,
      chunkSizeWarningLimit: 20_000,
      modulePreload: false,
      rolldownOptions: { output: { codeSplitting: false, entryFileNames: 'app.js', assetFileNames: 'app[extname]' } },
    },
  })
  const filer = fs.readdirSync(tmp).sort()
  if (filer.join() !== 'app.css,app.js,index.html') throw new Error(`Uventede filer fra bygningen: ${filer.join(', ')}`)
  const js = fs.readFileSync(path.join(tmp, 'app.js'), 'utf8')
  if (/https:\/\/[a-z]{20}\.supabase\.co/.test(js)) throw new Error('Udkastet peger på den rigtige database')

  // Billeder, der er nye eller ændret, siden pakkerne blev lavet
  try {
    git(rod, 'cat-file', '-e', `${billedCommit}^{commit}`)
  } catch {
    git(rod, 'fetch', '-q', 'origin', billedCommit)
  }
  const aendret = [
    ...git(rod, '-c', 'core.quotePath=false', 'diff', '--name-only', '--diff-filter=d', '--no-renames', billedCommit, '--', 'public').split('\n'),
    ...git(rod, '-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard', 'public').split('\n'),
  ]
    .filter((f) => ER_BILLEDE.test(f))
    .map((f) => f.slice('public/'.length))
  const start = fs.readFileSync(path.join(her, 'start.js'), 'utf8')
  const html = fs
    .readFileSync(path.join(tmp, 'index.html'), 'utf8')
    .replace(/^\s*<link rel="(icon|apple-touch-icon)".*\n/gm, '')
    .replace(/^\s*<meta (property="og:|name="twitter:).*\n/gm, '')
    .replace(/ crossorigin/g, '')
    .replace('<head>', '<head>\n    <script src="start.js"></script>')
  if (!html.includes('src="./app.js"') || !html.includes('href="./app.css"')) throw new Error('index.html ser anderledes ud end ventet')
  skriv(`v/${id}/index.html`, html)
  skriv(`v/${id}/app.js`, js)
  skriv(`v/${id}/app.css`, fs.readFileSync(path.join(tmp, 'app.css')))
  skriv(`v/${id}/start.js`, `window.UDKAST = ${JSON.stringify({ pakker: PAKKER, ekstra: aendret })}\n${start}`)
  if (aendret.length) skriv(`v/${id}/billeder.json`, JSON.stringify(Object.fromEntries(aendret.map((s) => [s, kode(rod, s)]))))
  fs.rmSync(tmp, { recursive: true, force: true })
  if (aendret.length > 80) console.log(`${aendret.length} billeder er nye siden pakkerne blev lavet. Kør med --billeder næste gang`)
}

/* ---------- Appen nu, bygget af origin/main i en mappe for sig ---------- */
const mainRod = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'udkast-main-')), 'hapzer')
git(repo, 'worktree', 'add', '-q', '--detach', mainRod, mainCommit)
try {
  if (!fs.existsSync(path.join(repo, 'node_modules'))) throw new Error('Kør npm ci først')
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(mainRod, 'node_modules'))
  if (valg.billeder) {
    const pakker = {}
    for (const f of git(mainRod, '-c', 'core.quotePath=false', 'ls-files', 'public').split('\n').filter((x) => ER_BILLEDE.test(x))) {
      const sti = f.slice('public/'.length)
      const navn = pakkeNavn(sti)
      if (navn) (pakker[navn] ??= {})[sti] = kode(mainRod, sti)
    }
    for (const [navn, p] of Object.entries(pakker)) skriv(`faelles/${navn}.json`, JSON.stringify(p))
  }
  await byg(mainRod, 'nu')
} finally {
  git(repo, 'worktree', 'remove', '--force', mainRod)
}
if (valg.pr) await byg(path.resolve(valg.rod), `pr-${valg.pr}`)

/* ---------- Ugens tilbud ---------- */
const tilbud = path.join(repo, 'public/offers.json')
if (fs.existsSync(tilbud)) skriv('faelles/offers.json', fs.readFileSync(tilbud))
else if (valg.billeder) throw new Error('Kør node scripts/fetch-offers.mjs først, så udkastet har tilbud')

/* ---------- Listen over udgaver. PR'er, der er merget eller lukket, ryger ud ---------- */
const lukket = (pr) => {
  try {
    return execFileSync('gh', ['api', `repos/kennethhojgard/hapzer/pulls/${Number(pr)}`, '--jq', '.state'], { encoding: 'utf8' }).trim() === 'closed'
  } catch {
    return false
  }
}
const fjern = []
const nu = new Date().toISOString()
const andre = gemt.udgaver.filter((u) => u.id !== 'nu' && u.id !== `pr-${valg.pr}`)
const udgaver = [{ id: 'nu', titel: 'Appen nu', kig: 'Sådan ser appen ud lige nu på app.hapzer.dk.', start: '#kalender', bygget: nu }]
if (valg.pr) udgaver.push({ id: `pr-${valg.pr}`, pr: Number(valg.pr), titel: valg.titel, kig: valg.kig, start: valg.start, bygget: nu })
for (const u of andre)
  if (lukket(u.pr)) fjern.push(...['index.html', 'app.js', 'app.css', 'start.js', 'billeder.json'].map((f) => `v/${u.id}/${f}`))
  else udgaver.push(u)
skriv('udgaver.json', JSON.stringify({ billedCommit, udgaver }, null, 1))
skriv('index.html', fs.readFileSync(path.join(her, 'index.html')))

const files = fs
  .readdirSync(ud, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => path.join(f.parentPath, f.name))
  .sort()
  .map((p) => ({ as: path.relative(ud, p), path: p }))
fs.writeFileSync(path.join(ud, 'udgiv.json'), JSON.stringify({ files, remove: fjern }, null, 1))
console.log(`\nKlar i udkast/ud/ (${files.length} filer). Udgiv med publish_files:`)
console.log(JSON.stringify({ files, remove: fjern }))
