// Laver blogsiden og artiklerne til hapzer.dk ud fra blog/*.html. Kør: node scripts/blog.mjs
// Top, menu og fod hentes fra hjemmeside/hjaelp.html, så de altid er ens. Ret aldrig hjemmeside/blog* i hånden.
// En ny artikel: læg en fil i blog/ med de samme linjer øverst som i de andre. Den nyeste står først, og højeste nr først på samme dato.
import { readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
const rod = new URL('../', import.meta.url)
const laes = (sti) => readFileSync(new URL(sti, rod), 'utf8')
const skriv = (sti, t) => writeFileSync(new URL(sti, rod), t)
const sikker = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const pind = (t) => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const dansk = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const HAPS = '<img src="billeder/haps/vink-moerk.svg" alt="" width="356" height="280">'

const artikler = readdirSync(new URL('blog/', rod)).filter((f) => f.endsWith('.html')).map((fil) => {
  const [top, tekst] = laes(`blog/${fil}`).split(/\n---\n/)
  const a = Object.fromEntries(top.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]))
  for (const felt of ['titel', 'kort', 'emner', 'billede', 'dato', 'nr', 'haps']) if (!a[felt]) throw new Error(`${fil} mangler "${felt}:"`)
  const afsnit = []
  const krop = tekst.replace(/<h2>(.*?)<\/h2>/g, (_, navn) => { afsnit.push([pind(navn), navn]); return `<h2 id="${pind(navn)}">${navn}</h2>` })
  const minutter = Math.max(1, Math.round(tekst.replace(/<[^>]+>/g, ' ').split(/\s+/).length / 180))
  return { ...a, navn: fil.slice(0, -5), krop, afsnit, minutter, emner: a.emner.split(',').map((e) => e.trim()) }
}).sort((a, b) => b.dato.localeCompare(a.dato) || b.nr - a.nr)

const kortDansk = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const minut = (n) => `${n} ${n === 1 ? 'minut' : 'minutter'}`
const emner = (a) => `<p class="emner">${a.emner.map((e) => `<span>${e}</span>`).join('')}</p>`
const naar = (a, form = dansk) => `<p class="naar"><time datetime="${a.dato}">${form.format(new Date(a.dato))}</time><span>${form === dansk ? `${minut(a.minutter)}s læsning` : `${a.minutter} min.`}</span></p>`
const kort = (a, stor, h = 'h2') => `<a class="indlaeg${stor ? ' forrest' : ''}" href="blog/${a.navn}.html"><span class="flise"><img src="billeder/blog/${a.billede}.svg" alt="" width="240" height="240"></span><div>${naar(a, kortDansk)}<${h}>${a.titel}</${h}><p>${a.kort}</p>${emner(a)}</div></a>`

const skabelon = laes('hjemmeside/hjaelp.html')
const byt = (t, fra, til) => { if (!fra.test(t)) throw new Error(`Skabelonen passer ikke: ${fra}`); return t.replace(fra, () => til) }
const side = ({ sti, titel, kort, klasse, top, boble, indhold, type }) => {
  let t = skabelon
  t = t.replaceAll('Hjælp til Hapzer', sikker(titel)).replaceAll('Kom godt i gang med Hapzer, find svar, og skriv til os.', sikker(kort)).replaceAll('https://hapzer.dk/hjaelp"', `https://hapzer.dk/${sti}"`)
  t = byt(t, /property="og:type" content="website"/, `property="og:type" content="${type}"`)
  t = byt(t, /class="morgen hej"/, `class="morgen hej ${klasse}"`)
  t = byt(t, /(?<=<div class="w indhold">)<div><h1>[\s\S]*?<\/div><\/div>(?=<\/div>\s*<svg class="forgrund")/, `<div>${top}</div>`)
  t = byt(t, /(?<=<p class="boble" aria-live="polite">).*?(?=<\/p>)/, boble)
  t = byt(t, /<main id="indhold">[\s\S]*<\/main>/, `<main id="indhold">\n${indhold}\n</main>`)
  t = t.replace(/<script src="(retter|skaerme)\.js"><\/script>\n/g, '').replace('<script src="side.js"></script>', '<script src="side.js"></script>\n<script src="blog.js"></script>')
  // Artiklerne ligger i en mappe, så deres links skal et trin op
  if (sti.includes('/')) t = t.replace(/(href|src)="(?!https?:|#|mailto:|data:)/g, '$1="../')
  return t
}
const KANT = '<svg class="kant" viewBox="0 0 1440 130" preserveAspectRatio="none" aria-hidden="true">' + skabelon.match(/<svg class="kant"[^>]*>([\s\S]*?)<\/svg>/)[1].replace(/fill="[^"]*"/g, '') + '</svg>'

rmSync(new URL('hjemmeside/blog/', rod), { recursive: true, force: true })
mkdirSync(new URL('hjemmeside/blog/', rod))
skriv('hjemmeside/blog.html', side({
  sti: 'blog', titel: 'Hapzers blog', kort: 'Idéer til aftensmaden og korte råd om madplan, rester og fryser.', klasse: 'blogtop', type: 'website',
  top: '<h1>Læs, mens gryden simrer</h1><p class="lead">Idéer til aftensmaden og korte råd om madplan, rester og fryser.</p>',
  boble: 'Vælg en. Jeg rører rundt så længe.',
  indhold: `<section class="blogliste"><div class="w">${artikler.map((a, i) => kort(a, i === 0)).join('\n')}</div>\n${KANT}</section>`,
}))
for (const a of artikler) {
  const andre = artikler.filter((x) => x !== a).sort((x, y) => y.emner.filter((e) => a.emner.includes(e)).length - x.emner.filter((e) => a.emner.includes(e)).length).slice(0, 2)
  // Links mellem artikler i teksten skrives som filnavne. Trinnet op bliver sat på til sidst
  const krop = a.krop.replace(/href="([\w-]+\.html)"/g, 'href="blog/$1"')
  skriv(`hjemmeside/blog/${a.navn}.html`, side({
    sti: `blog/${a.navn}`, titel: a.titel, kort: a.kort, klasse: 'artikeltop', type: 'article',
    top: `<a class="tilbage" href="blog.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>Alle artikler</a>${emner(a)}<h1>${a.titel}</h1><p class="lead">${a.kort}</p>${naar(a)}`,
    boble: a.haps,
    indhold: `<section class="laes"><div class="w"><article>${krop}</article>
<aside><nav class="indholdsliste" aria-label="I artiklen"><h2>I artiklen</h2><ol>${a.afsnit.map(([id, navn]) => `<li><a href="#${id}">${navn}</a></li>`).join('')}</ol><a class="op" href="#top">Til toppen</a></nav></aside></div>\n${KANT}</section>
<section class="blogliste flere"><div class="w"><h2>Læs også</h2>${andre.map((x) => kort(x, false, 'h3')).join('\n')}</div>\n${KANT}</section>`,
  }))
}
const kortet = laes('hjemmeside/sitemap.xml').replace(/  <url><loc>https:\/\/hapzer\.dk\/blog.*\n/g, '')
skriv('hjemmeside/sitemap.xml', kortet.replace('</urlset>', ['blog', ...artikler.map((a) => `blog/${a.navn}`)].map((s) => `  <url><loc>https://hapzer.dk/${s}</loc></url>\n`).join('') + '</urlset>'))
console.log(artikler.map((a) => `${a.navn}: ${minut(a.minutter)}`).join('\n'))
