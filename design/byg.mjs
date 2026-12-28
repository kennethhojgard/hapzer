/**
 * Bygger UI-biblioteket ud fra appens egen kode:  node design/byg.mjs
 *   design/UI-BIBLIOTEK.md   reglerne samlet (lægges i repoet)
 *   design/ud/project/       siden til designsystemet på claude.ai (lægges ikke i repoet)
 *   design/ud/billeder/      skærmbilleder i lys og mørk til kontrol
 * Kræver Playwright, som ikke er en del af appen: npm i -g playwright
 */
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { createServer } from 'vite'
import postcss from 'postcss'

const rod = path.resolve(import.meta.dirname, '..')
const ud = path.join(rod, 'design/ud/project')
const skud = path.join(rod, 'design/ud/billeder')
const { chromium } = createRequire(path.join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright')
fs.rmSync(path.join(rod, 'design/ud'), { recursive: true, force: true })
fs.mkdirSync(skud, { recursive: true })
const skriv = (p, s) => {
  fs.mkdirSync(path.dirname(path.join(ud, p)), { recursive: true })
  fs.writeFileSync(path.join(ud, p), s)
}

/* ---------- Appens stylesheets, gjort klar til visning i en ramme ---------- */
const filer = ['src/index.css', ...['pickers', 'shopping-extras', 'thermomix', 'cookmode', 'shopmode', 'household'].map((f) => `src/components/${f}.css`), 'design/bibliotek.css']
const css = filer
  .map((f) => {
    const r = postcss.parse(fs.readFileSync(path.join(rod, f), 'utf8'))
    r.walkAtRules('media', (m) => {
      // Rammen er lav, så regler for lave skærme må ikke slå til
      if (m.params.includes('max-height')) return m.remove()
      if (!m.params.includes('prefers-color-scheme: dark')) return
      const rest = m.params.replace(/\s*(and\s*)?\(prefers-color-scheme: dark\)\s*(and\s*)?/, '')
      // Siden skifter tema med data-theme i stedet for telefonens indstilling
      m.walkRules((x) => {
        if (x.parent.type === 'atrule' && /keyframes/.test(x.parent.name)) return
        x.selectors = x.selectors.map((s) => (s === ':root' ? '[data-theme="dark"]' : `[data-theme="dark"] ${s}`))
      })
      if (rest) m.params = rest
      else m.replaceWith(m.nodes)
    })
    // Højder regnes ud fra en telefon på 400 x 880 px
    r.walkDecls((d) => {
      d.value = d.value.replace(/(\d+(?:\.\d+)?)(dvh|svh|vh|vw)\b/g, (_, n, u) => `${+((n / 100) * (u === 'vw' ? 400 : 880)).toFixed(1)}px`)
    })
    return `/* ${f} */\n${r.toString()}`
  })
  .join('\n')
skriv('components/bundle.css', css)

/* ---------- Elementerne, som appen selv tegner dem ---------- */
const server = await createServer({ root: rod, logLevel: 'error', server: { port: 5199 } })
await server.listen()
const browser = await chromium.launch()
const side = await browser.newPage({ viewport: { width: 1100, height: 880 } })
side.on('pageerror', (e) => console.log('FEJL', e.message))
await side.goto('http://localhost:5199/design/bibliotek.html')
await side.waitForSelector('body[data-klar]', { timeout: 60000 })
const elementer = await side.evaluate(() =>
  window.bibliotek.map((e) => {
    const s = document.querySelector(`[data-element="${e.id}"] .vis`)
    s.querySelectorAll('img').forEach((i) => ['srcset', 'sizes', 'loading', 'decoding', 'referrerpolicy'].forEach((a) => i.removeAttribute(a)))
    return { ...e, html: s.outerHTML }
  }),
)

/* ---------- Farver, afstand og hjørner læst ud af appen ---------- */
const brug = JSON.parse(fs.readFileSync(path.join(rod, 'design/tokens-brug.json'), 'utf8'))
const laes = () =>
  side.evaluate((navne) => {
    const p = document.body.appendChild(document.createElement('i'))
    const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
    const ud = {}
    for (const n of navne) {
      p.style.background = `var(--${n})`
      c.clearRect(0, 0, 1, 1)
      c.fillStyle = getComputedStyle(p).backgroundColor
      c.fillRect(0, 0, 1, 1)
      ud[n] = '#' + [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x.toString(16).padStart(2, '0')).join('')
    }
    p.remove()
    return ud
  }, Object.keys(brug.color))
await side.emulateMedia({ colorScheme: 'light' })
const lys = await laes()
await side.emulateMedia({ colorScheme: 'dark' })
const moerk = await laes()
const roed = postcss.parse(fs.readFileSync(path.join(rod, 'src/index.css'), 'utf8')).first
const vaerdi = Object.fromEntries(roed.nodes.filter((n) => n.type === 'decl').map((d) => [d.prop.slice(2), d.value]))
const liste = (o) => ({ tokens: Object.entries(o).map(([name, usage]) => ({ name, value: vaerdi[name], usage })) })
const jakarta = (name, fontSize, lineHeight, fontWeight, usage, sample) => ({ name, fontSize, lineHeight, fontWeight, usage, sample })
skriv(
  'tokens.json',
  JSON.stringify(
    {
      name: 'Hapzer',
      version: 1,
      color: { themes: [{ id: 'light', name: 'Lys' }, { id: 'dark', name: 'Mørk' }], tokens: Object.entries(brug.color).map(([name, usage]) => ({ name, value: { light: lys[name], dark: moerk[name] }, usage })) },
      type: {
        fonts: [{ family: 'Plus Jakarta Sans Variable', file: 'fonts/plus-jakarta-sans.woff2', weight: '200 800' }],
        families: { heading: "'Plus Jakarta Sans Variable', system-ui, sans-serif", body: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
        groups: [
          { name: 'Overskrifter', family: 'heading', styles: [
            jakarta('side', '30px', 1.15, 700, 'Sidens navn i topbanneret', 'Madplan'),
            jakarta('ark', '21px', 1.2, 700, 'Titel i bundark og på dagskort', 'Hvad skal I spise?'),
            jakarta('kort', '17px', 1.25, 700, 'Overskrift i kort', 'Ugens budget')] },
          { name: 'Tekst', family: 'body', styles: [
            jakarta('laes', '16px', 1.5, 400, 'Fremgangsmåde og felter', 'Kog kartoflerne møre, og hæld vandet fra.'),
            jakarta('tekst', '15px', 1.45, 400, 'Almindelig tekst', 'Bruges, når Hapzer foreslår retter.'),
            jakarta('hjaelp', '13px', 1.4, 400, 'Hjælpetekst og oplysninger', 'Vises for alle i husstanden'),
            jakarta('maerke', '12px', 1.2, 600, 'Chips og mærker', 'Derhjemme')] },
        ],
      },
      spacing: liste(brug.spacing),
      radius: liste(brug.radius),
      shadow: liste(brug.shadow),
      meta: { source: 'github', repo: 'kennethhojgard/hapzer', build: 'design/byg.mjs' },
    },
    null,
    1,
  ),
)
fs.mkdirSync(path.join(ud, 'fonts'), { recursive: true })
fs.copyFileSync(path.join(rod, 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'), path.join(ud, 'fonts/plus-jakarta-sans.woff2'))

/* ---------- Filerne ---------- */
const billede = (url) => {
  const p = decodeURIComponent(url.split('?')[0])
  const fra = [path.join(rod, p), path.join(rod, 'public', p)].find((f) => fs.existsSync(f))
  if (!fra) throw new Error(`Mangler billede: ${url}`)
  const type = { webp: 'image/webp', svg: 'image/svg+xml', png: 'image/png' }[path.extname(fra).slice(1)]
  return `data:${type};base64,${fs.readFileSync(fra).toString('base64')}`
}
for (const e of elementer) {
  e.html = e.html.replace(/src="(\/[^"]+)"/g, (_, u) => `src="${billede(u.replaceAll('&amp;', '&'))}"`)
  skriv(`components/${e.id}/README.md`, e.regel + '\n')
}
const forside = fs.readFileSync(path.join(rod, 'design/forside.html'), 'utf8')
const hoved = JSON.stringify({ format: 4, namespace: 'Hapzer', components: elementer.map((e) => ({ name: e.id })) })
const proev = fs.readFileSync(path.join(rod, 'design/proev.js'), 'utf8').replace('__HEAD__', hoved).replace('* @ds-bundle: ', '* @ds-bundle: ')
skriv('components/bundle.js', proev)
skriv('README.md', fs.readFileSync(path.join(rod, 'design/README.md'), 'utf8'))
// Faste filer til siden: listen over uploadede logoer og teksten til dem
fs.cpSync(path.join(rod, 'design/artefakt'), ud, { recursive: true })

/* ---------- Mål højden og tag skærmbilleder i begge temaer ---------- */
const font = `@font-face{font-family:'Plus Jakarta Sans Variable';src:url(../../fonts/plus-jakarta-sans.woff2);font-weight:200 800}`
const ramme = (html, tema) => `<!doctype html><html lang="da" data-theme="${tema}"><meta charset="utf-8"><style>${font}</style><link rel="stylesheet" href="../bundle.css"><body>${html}<script src="../bundle.js"></script></body></html>`
const proeve = await browser.newPage({ viewport: { width: 1000, height: 300 } })
const fejl = []
proeve.on('pageerror', (e) => fejl.push(e.message))
proeve.on('requestfailed', (r) => fejl.push(r.url()))
const alle = [...elementer.map((e) => ({ id: e.id, gruppe: e.gruppe, html: e.html })), { id: 'Cover', html: forside, h: 300 }]
for (const e of alle) {
  const fil = path.join(ud, 'components', e.id, 'proeve.html')
  fs.mkdirSync(path.dirname(fil), { recursive: true })
  for (const tema of ['light', 'dark']) {
    fs.writeFileSync(fil, ramme(e.html, tema))
    await proeve.setViewportSize({ width: 1000, height: 300 })
    await proeve.goto(`file://${fil}`)
    await proeve.evaluate(() => document.fonts.ready)
    e.h ??= Math.ceil(await proeve.evaluate(() => document.body.getBoundingClientRect().height))
    await proeve.screenshot({ path: path.join(skud, `${e.id}-${tema}.png`), fullPage: true })
  }
  // Tekst må ikke løbe ud over en knap, heller ikke på en smal telefon
  for (const width of [320, 360, 390]) {
    await proeve.setViewportSize({ width, height: 800 })
    if (e.id !== 'Cover') fejl.push(...(await proeve.evaluate(([id, w]) => [
      ...[...document.querySelectorAll('button:not(.filter-btn), .chip, .btn')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => `${id} ${w}px: "${b.textContent}"`),
      ...(document.documentElement.scrollWidth > w ? [`${id} ${w}px: siden er for bred`] : []),
    ], [e.id, width])))
  }
  fs.rmSync(fil)
  skriv(`components/${e.id}/preview.html`, `<!-- @dsCard ${e.gruppe ? `group="${e.gruppe}" ` : ''}height=${Math.min(e.h, 4000)} -->\n<!doctype html>\n<html lang="da">\n<head><meta charset="utf-8"></head>\n<body>${e.html}</body>\n</html>\n`)
}
await browser.close()
await server.close()

/* ---------- Reglerne samlet til repoet ---------- */
const grupper = [...new Set(elementer.map((e) => e.gruppe))]
fs.writeFileSync(
  path.join(rod, 'design/UI-BIBLIOTEK.md'),
  `<!-- Laves af design/byg.mjs ud fra design/bibliotek.tsx. Ret reglerne der. -->\n# Hapzers UI-bibliotek\n\n` +
    grupper.map((g) => `## ${g}\n\n` + elementer.filter((e) => e.gruppe === g).map((e) => `### ${e.id}\n\n${e.regel}\n`).join('\n')).join('\n'),
)
console.log(`${elementer.length} elementer`, fejl.length ? `\nTJEK:\n${[...new Set(fejl)].join('\n')}` : 'uden fejl')
