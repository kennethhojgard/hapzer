// Bevægelse på siden. Alt indhold kan læses uden dette script.
{
  // Bloggens artikler ligger i en mappe, så billederne findes ud fra scriptets egen adresse
  const ROD = new URL('.', document.currentScript.src).href
  const ro = matchMedia('(prefers-reduced-motion: reduce)').matches
  const smal = matchMedia('(max-width: 860px)')
  // Samme betingelse som i stil.css: hvert afsnit fylder én skærm, og et swipe går til det næste
  const enSkaerm = matchMedia('(max-width: 600px) and (orientation: portrait) and (min-device-height: 730px)')
  // Browseren afbryder et swipe, hvis noget flytter sig på siden imens. Derfor holder alt pause, til siden ligger stille
  let ruller = false
  const ventende = new Map()
  const iRo = (navn, fn) => { if (ruller) ventende.set(navn, fn); else fn() }
  if (enSkaerm.matches) {
    let finger = false, stille
    const stop = () => { ruller = true; document.documentElement.classList.add('ruller'); clearTimeout(stille) }
    const start = () => {
      clearTimeout(stille)
      stille = setTimeout(() => {
        if (finger) return
        ruller = false
        document.documentElement.classList.remove('ruller')
        const alle = [...ventende.values()]
        ventende.clear()
        alle.forEach((fn) => fn())
      }, 180)
    }
    addEventListener('touchstart', () => { finger = true; stop() }, { passive: true })
    for (const h of ['touchend', 'touchcancel']) addEventListener(h, (e) => { finger = e.touches.length > 0; start() }, { passive: true })
    addEventListener('scroll', () => { if (!ruller) stop(); start() }, { passive: true })
  }
  const klem = (x) => Math.max(0, Math.min(1, x))
  document.documentElement.classList.add('js')

  // Alle links til appen følger adresse.js
  document.querySelectorAll('[data-app]').forEach((a) => (a.href = APP_ADRESSE + a.dataset.app))

  // Burgermenuen fylder skærmen. Den folder sig sammen igen, når man vælger noget, trykker på krydset eller Escape
  const menu = document.querySelector('.menu')
  if (menu) {
    const knappen = menu.firstElementChild
    const resten = document.querySelectorAll('main, footer')
    const lukket = () => { menu.open = false; menu.classList.remove('lukker') }
    const luk = () => {
      if (!menu.open || menu.classList.contains('lukker')) return
      resten.forEach((e) => (e.inert = false))
      knappen.setAttribute('aria-label', 'Menu')
      if (ro) return lukket()
      menu.classList.add('lukker')
      setTimeout(lukket, 310)
    }
    knappen.addEventListener('click', (e) => {
      if (menu.open) { e.preventDefault(); return luk() }
      // Toppen skal stå helt oppe, så logo og kryds ligger samme sted som før
      scrollTo({ top: 0, behavior: 'instant' })
      resten.forEach((e) => (e.inert = true))
      knappen.setAttribute('aria-label', 'Luk menuen')
    })
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => {
      luk()
      // Et afsnit på samme side står klar bag menuen, når den folder sig sammen
      const maal = a.hash && a.pathname === location.pathname && document.querySelector(a.hash)
      if (!maal) return
      e.preventDefault()
      history.pushState(null, '', a.hash)
      maal.scrollIntoView({ behavior: 'instant' })
    }))
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { luk(); knappen.focus() } })
    smal.addEventListener('change', () => { if (!smal.matches) luk() })
    // Går man tilbage til siden, skal menuen ikke stå åben
    addEventListener('pageshow', (e) => { if (e.persisted) luk() })
  }

  // Gør et link til en knap. Adressen fjernes helt, for nogle fremvisere åbner ethvert link
  // i en ny fane, selv om siden selv håndterer klikket
  const knap = (a, handling) => {
    a.removeAttribute('href')
    a.setAttribute('role', 'button')
    a.setAttribute('aria-haspopup', 'dialog')
    a.tabIndex = 0
    a.addEventListener('click', handling)
    a.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      handling()
    })
  }

  // På computer viser knapperne en QR-kode til telefonen. På mobil åbner de appen direkte
  const kode = document.querySelector('.qr')
  // Tegner koden som SVG med plads til ikonet i midten. Niveau H tåler, at op til 30 % er dækket
  const tegnKode = (adresse) => {
    const q = qrcode(0, 'H')
    q.addData(adresse)
    q.make()
    const n = q.getModuleCount()
    const midt = n / 2
    const fri = Math.round(n * 0.1)
    let felter = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const hjoerne = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
      const ikon = Math.abs(x + 0.5 - midt) < fri && Math.abs(y + 0.5 - midt) < fri
      if (q.isDark(y, x) && !hjoerne && !ikon) felter += `M${x + 0.3} ${y}h.4a.3.3 0 0 1 .3.3v.4a.3.3 0 0 1-.3.3h-.4a.3.3 0 0 1-.3-.3v-.4a.3.3 0 0 1 .3-.3z`
    }
    const hjoerner = [[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke="#143A1D"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".8" fill="#339551"/>`).join('')
    const b = fri * 2 - 0.8
    return `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="QR-kode, der åbner Hapzer"><path fill="#143A1D" d="${felter}"/>${hjoerner}<image href="${ROD}billeder/ikon.png" x="${midt - b / 2}" y="${midt - b / 2}" width="${b}" height="${b}"/></svg>`
  }
  const computer = !matchMedia('(pointer: coarse)').matches && kode?.showModal && typeof qrcode !== 'undefined'
  if (computer) {
    document.querySelectorAll('[data-app]').forEach((a) => {
      // Retterne i båndet har deres eget pop-up
      if (a.closest('.baand')) return
      knap(a, () => {
        const adresse = APP_ADRESSE + a.dataset.app
        kode.querySelector('.kode').innerHTML = tegnKode(adresse)
        kode.querySelector('p').textContent = `Ret kameraet mod koden, så åbner ${a.dataset.app ? 'opskriften' : 'Hapzer'} på telefonen.`
        kode.querySelector('a').href = adresse
        kode.showModal()
      })
    })
    kode.querySelector('.luk').addEventListener('click', () => kode.close())
    kode.addEventListener('click', (e) => { if (e.target === kode) kode.close() })
  }

  // Et tryk på Haps, og grøntsagen bliver spist. Så gror der en ny op
  const haps = document.querySelector('.haps')
  if (haps) {
    const boble = document.querySelector('.boble')
    const figur = haps.querySelector('img')
    const mad = document.querySelector('.bed > img')
    const groent = ['gulerod', 'broccoli', 'graeskar', 'roedbede', 'aubergine']
    const ord = ['Haps!', 'Mums. En til?', 'Det smager af aftensmad', 'Haps, haps!', 'Bare en lille en mere']
    const vis = (navn) => (figur.src = `${ROD}billeder/haps/${navn}-moerk.svg`)
    const vent = (ms) => new Promise((ok) => setTimeout(ok, ms))
    let antal = 0, optaget = false
    new Image().src = ROD + 'billeder/haps/tygger-moerk.svg'
    haps.addEventListener('click', async () => {
      if (optaget) return
      optaget = true
      const midt = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width * 0.45, r.y + r.height * 0.5] }
      const [hx, hy] = midt(haps)
      const [mx, my] = midt(mad)
      if (!ro) await mad.animate([{ transform: 'none' }, { transform: `translate(${(hx - mx) / 2}px, ${hy - my - 60}px) scale(.8)` }, { transform: `translate(${hx - mx}px, ${hy - my}px) scale(.3)` }], { duration: 480, easing: 'ease-in' }).finished
      mad.classList.add('spist')
      vis('tygger')
      boble.textContent = ord[antal++ % ord.length]
      mad.src = `${ROD}billeder/flad/${groent[antal % groent.length]}.svg`
      if (!ro) haps.animate([{ transform: 'none' }, { transform: 'scale(1.07, .92)' }, { transform: 'scale(.97, 1.05)' }, { transform: 'none' }], { duration: 420, iterations: 2 })
      await vent(1000)
      vis('vink')
      mad.classList.remove('spist')
      if (!ro) mad.animate([{ transform: 'translateY(40px) scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' })
      optaget = false
    })
  }

  // Haps sover i bunden af siden. Et tryk vækker ham et øjeblik, og så falder han i søvn igen
  const sover = document.querySelector('.gaa > img')
  if (sover) {
    const seng = document.createElement('button')
    const siger = document.createElement('span')
    seng.type = 'button'
    seng.className = 'sover'
    seng.setAttribute('aria-label', 'Væk Haps')
    siger.setAttribute('role', 'status')
    sover.replaceWith(seng)
    seng.append(sover, siger)
    const ord = ['Hvad? Er der mad?', 'Bare fem minutter til', 'Jeg drømte om pizza', 'Er det morgen?', 'Tys, jeg er så mæt']
    const vis = (navn) => (sover.src = sover.src.replace(/[a-z]+-moerk/, `${navn}-moerk`))
    const vent = (ms) => new Promise((ok) => setTimeout(ok, ms))
    // Billederne hentes, når Haps er på vej ind på skærmen, så de er klar ved første tryk
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return
      o.disconnect()
      for (const navn of ['vaagen', 'blunder', 'traet']) new Image().src = sover.src.replace('sover', navn)
    }).observe(seng)
    let antal = 0, vaagen = false
    seng.addEventListener('click', async () => {
      if (vaagen) return
      vaagen = true
      vis('vaagen')
      siger.textContent = ord[antal++ % ord.length]
      seng.classList.add('oppe')
      if (!ro) seng.animate([{ transform: 'none' }, { transform: 'scale(1.08, .88)' }, { transform: 'translateY(-14px) scale(.95, 1.08)' }, { transform: 'scale(1.03, .96)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' })
      for (const [navn, ms] of [['blunder', 1000], ['vaagen', 130], ['traet', 900], ['blunder', 550]]) { await vent(ms); vis(navn) }
      seng.classList.remove('oppe')
      await vent(400)
      vis('sover')
      vaagen = false
    })
  }

  // De fire skærme skifter selv, når mærket er fyldt op, indtil man selv vælger
  const valg = [...document.querySelectorAll('.valg')]
  if (valg.length) {
    const ramme = document.querySelector('.skaerme')
    const billeder = [...ramme.querySelectorAll('.tlf img')]
    const hjaelper = [...ramme.querySelectorAll('.hjaelper img')]
    const vis = (i) => {
      valg.forEach((v, j) => v.setAttribute('aria-pressed', j === i))
      ramme.querySelector('.forklar').textContent = valg[i].lastElementChild.textContent
      for (const r of [billeder, hjaelper]) r.forEach((b, j) => b.classList.toggle('paa', j === i))
    }
    if (!ro) {
      ramme.classList.add('auto')
      new IntersectionObserver(([e]) => iRo('ramme', () => ramme.classList.toggle('ses', e.isIntersecting)), { threshold: 0.3 }).observe(ramme)
    }
    valg.forEach((v, i) => {
      v.addEventListener('click', () => { ramme.classList.remove('auto'); vis(i) })
      v.addEventListener('animationend', (e) => { if (e.animationName.startsWith('fyld')) vis((i + 1) % valg.length) })
    })
  }

  // Funktionssiden: et tryk på et punkt viser det på telefonen (skaerme.js). På mobil står forklaringen over telefonen
  document.querySelectorAll('.scene:has(.tlf)').forEach((scene) => {
    const navne = [...scene.querySelectorAll('.ord li b')]
    const felt = document.createElement('p')
    felt.className = 'valgte'
    felt.setAttribute('aria-live', 'polite')
    // Skærmen kalder selv marker, når man bladrer videre inde i den
    scene.marker = (i) => {
      navne.forEach((b, j) => b.setAttribute('aria-pressed', j === i))
      felt.textContent = navne[i].nextElementSibling.textContent
    }
    const vaelg = (i) => { scene.marker(i); scene.dispatchEvent(new CustomEvent('punkt', { detail: i })) }
    navne.forEach((b, i) => {
      b.setAttribute('role', 'button')
      b.tabIndex = 0
      b.addEventListener('click', () => vaelg(i))
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vaelg(i) } })
    })
    scene.querySelector('.ord').append(felt)
    scene.marker(0)
  })

  // Pop-uppet med en længere forklaring. Teksterne står i siden ved det, de hører til
  const mere = document.querySelector('.loefte')
  // Faner i et pop-up på telefon, så man ikke skal scrolle. Uden faner i brug viser stil.css det hele på én gang
  const delOp = (boks, felt) => {
    const knapper = [...boks.querySelectorAll('.faner button')]
    const vaelg = (i) => {
      felt.dataset.fane = i
      knapper.forEach((k, n) => k.setAttribute('aria-pressed', n === i))
      felt.scrollTop = 0
    }
    knapper.forEach((k, i) => k.addEventListener('click', () => vaelg(i)))
    return vaelg
  }
  const visDel = mere && delOp(mere, mere.querySelector('.mere'))
  const forklar = (navn, indhold, ikon) => {
    visDel(0)
    mere.classList.toggle('delt', !ikon)
    const fad = mere.querySelector('.fad')
    fad.style.display = ikon ? '' : 'none'
    fad.innerHTML = ikon || ''
    mere.querySelector('h2').textContent = navn
    mere.querySelector('.mere').replaceChildren(indhold)
    mere.showModal()
    mere.scrollTop = 0
    mere.querySelector('h2').focus({ preventScroll: true })
  }
  if (mere) {
    mere.querySelector('.luk').addEventListener('click', () => mere.close())
    mere.addEventListener('click', (e) => { if (e.target === mere) mere.close() })
    document.querySelector('.adgang').addEventListener('click', () => {
      const f = document.createDocumentFragment()
      f.append(document.querySelector('.brug').cloneNode(true), document.querySelector('.fin').cloneNode(true))
      forklar('Adgang til jeres kalender', f)
    })
  }

  // Sammenligningen af Gratis og Plus
  const sammen = document.querySelector('.sammen')
  if (sammen) {
    document.querySelector('[data-sammenlign]').addEventListener('click', () => { sammen.showModal(); sammen.querySelector('h2').focus({ preventScroll: true }) })
    sammen.querySelector('.luk').addEventListener('click', () => sammen.close())
    sammen.addEventListener('click', (e) => { if (e.target === sammen) sammen.close() })
  }

  // Haps hopper rundt om bordet og sætter sig ved et løfte ad gangen, indtil man selv vælger
  const bord = document.querySelector('.bord')
  if (bord) {
    const gaest = bord.querySelector('.gaest')
    const maerker = [...bord.querySelectorAll('.lap')]
    const tallerkener = [...bord.querySelectorAll('.tal')]
    // Stolene i samme rækkefølge som løfterne: øverst til venstre og højre, nederst til venstre og højre
    const pladser = [[16, 25.5], [84, 25.5], [16, 95], [84, 95]]
    const runde = [1, 3, 0, 2]
    const tur = [0, 1, 3, 2]
    let nu = 0, hop
    // Haps' plads skrives med det samme, og selve hoppet er kun en forskydning, så siden ikke skal regne om undervejs
    const forskudt = (dx, dy) => `${-43 + dx / 0.32}% ${-96 + dy / 0.2517}%`
    const saet = (i, lyser = [i]) => {
      const [fx, fy] = pladser[nu], [x, y] = pladser[i]
      let start = forskudt(fx - x, fy - y)
      if (hop?.playState === 'running') {
        const [a, b] = getComputedStyle(gaest).translate.split(' ').map(parseFloat)
        start = forskudt(fx - x + (a + 43) * 0.32, fy - y + (b + 96) * 0.2517)
      }
      if (i !== nu) hop?.cancel()
      maerker.forEach((m, k) => m.classList.toggle('valgt', lyser.includes(k)))
      tallerkener.forEach((t, k) => t.classList.toggle('paa', k === i))
      gaest.style.setProperty('--x', `${x}%`)
      gaest.style.setProperty('--y', `${y}%`)
      gaest.classList.toggle('hoejre', x > 50)
      const sidder = () => gaest.classList.toggle('foran', y > 50)
      if (ro || i === nu) { nu = i; return sidder() }
      nu = i
      gaest.classList.add('foran')
      hop = gaest.animate([
        { translate: start, transform: 'scale(1.08, .88)', easing: 'cubic-bezier(.2,.7,.4,1)' },
        { translate: forskudt((fx - x) / 2, Math.min(fy, y) - y - (fy === y ? 14 : 4)), transform: 'scale(.95, 1.08)', offset: 0.5, easing: 'cubic-bezier(.6,0,.8,.3)' },
        { translate: forskudt(0, 0), transform: 'scale(1.1, .86)', offset: 0.86 },
        { translate: forskudt(0, 0), transform: 'none' },
      ], { duration: 720 })
      hop.onfinish = sidder
    }
    const vis = (i) => forklar(maerker[i].textContent, maerker[i].closest('li').querySelector('template').content.cloneNode(true), tallerkener[i].innerHTML)
    // På computer og telefon bliver afsnittet stående, til Haps har været hele vejen rundt. Ellers går han selv rundt
    const bordet = bord.closest('.bordet')
    const bordTur = matchMedia('(min-width: 861px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)')
    const paaTur = () => enSkaerm.matches || bordTur.matches
    for (let i = 0; i < 4; i++) {
      const h = document.createElement('i')
      h.className = 'holdt'
      h.style.setProperty('--nr', i)
      bordet.append(h)
    }
    bordet.classList.add('stopvis')
    let trin = -1
    const sid = (k) => { if (k !== trin) { trin = k; saet(tur[k], tur.slice(0, k + 1)) } }
    const gaaTil = (k) => {
      const r = bordet.getBoundingClientRect()
      sid(k)
      scrollTo({ top: scrollY + r.top + (r.height - bordet.querySelector('.fast').offsetHeight) * (enSkaerm.matches ? k / 3 : (k + 0.5) / 4), behavior: 'instant' })
    }
    const maal = () => {
      if (!paaTur()) { trin = -1; return }
      const r = bordet.getBoundingClientRect()
      const t = klem(-r.top / (r.height - bordet.querySelector('.fast').offsetHeight))
      sid(enSkaerm.matches ? Math.round(t * 3) : Math.min(3, Math.floor(t * 4)))
    }
    addEventListener('scroll', () => { if (enSkaerm.matches) iRo('bordtur', maal); else maal() }, { passive: true })
    // Haps når at lande på stolen, før pop-uppet åbner
    let venter
    const vaelg = (i) => {
      const flytter = i !== nu && !ro
      bord.classList.remove('auto')
      if (paaTur()) gaaTil(tur.indexOf(i))
      else saet(i)
      clearTimeout(venter)
      venter = setTimeout(() => vis(i), flytter ? 560 : 0)
    }
    saet(0)
    maerker.forEach((m, i) => {
      m.addEventListener('click', () => vaelg(i))
      m.addEventListener('animationend', (e) => { if (e.animationName.startsWith('fyld')) saet(runde[i]) })
    })
    tallerkener.forEach((t, i) => t.addEventListener('click', () => vaelg(i)))
    const indstil = () => { bord.classList.toggle('auto', !ro && !paaTur()); maal() }
    indstil()
    addEventListener('resize', () => iRo('bordtur', indstil))
    if (!ro) {
      new IntersectionObserver(([e]) => iRo('bord', () => bord.classList.toggle('ses', e.isIntersecting)), { threshold: 0.35 }).observe(bord)
    }
  }

  // Turen fra plan til tallerken følger rulningen
  const rejse = document.querySelector('.rejse')
  const morgen = document.querySelector('.morgen')
  if (rejse) {
    const sti = document.querySelector('#sti')
    const gaaet = document.querySelector('#gaaet')
    const vandrer = document.querySelector('.vandrer')
    const ting = [...vandrer.children]
    const stop = [...document.querySelectorAll('.stop li')]
    const laengde = sti.getTotalLength()
    const vedX = (x) => { let a = 0, b = laengde; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; sti.getPointAtLength(m).x < x ? (a = m) : (b = m) } return a }
    const punkter = [150, 450, 750, 1050].map(vedX)
    gaaet.style.strokeDasharray = `${laengde}`
    // På telefon bliver afsnittet stående, mens hvert swipe går ét stop frem. Felterne .holdt er de fire steder, siden
    // standser (stil.css). Haps følger fingeren med en CSS-tidslinje, og ældre browsere flytter ham, når siden ligger stille
    const foelger = !ro && CSS.supports('animation-timeline: view()')
    for (let i = 0; i < 4; i++) {
      const h = document.createElement('i')
      h.className = 'holdt'
      h.style.setProperty('--nr', i)
      rejse.append(h)
    }
    rejse.classList.add('stopvis')
    rejse.classList.toggle('foelger', foelger)
    const flyt = () => {
      if (morgen && !enSkaerm.matches) morgen.style.setProperty('--s', ro ? 0 : klem(scrollY / 600).toFixed(3))
      let p
      if (enSkaerm.matches) {
        vandrer.style.left = ''
        stop.forEach((e, i) => rejse.style.setProperty(`--y${i}`, `${e.offsetTop}px`))
        const holdt = [...rejse.querySelectorAll('.holdt')].map((e) => Math.abs(e.getBoundingClientRect().top))
        p = holdt.indexOf(Math.min(...holdt))
        vandrer.style.top = foelger ? '' : `${stop[p].offsetTop}px`
      } else if (smal.matches) {
        const r = document.querySelector('.stiramme').getBoundingClientRect()
        const max = stop[3].offsetTop
        const y = ro ? 0 : Math.max(0, Math.min(max, innerHeight * 0.45 - r.top))
        let i = 0
        while (i < 2 && y > stop[i + 1].offsetTop) i++
        p = i + klem((y - stop[i].offsetTop) / (stop[i + 1].offsetTop - stop[i].offsetTop))
        vandrer.style.left = ''
        vandrer.style.top = `${y}px`
      } else {
        const r = rejse.getBoundingClientRect()
        // Lidt pause ved hvert stop, så man når at læse
        const t = ro ? 3 : klem((-r.top / (r.height - innerHeight)) * 1.12 - 0.06) * 3
        const hel = Math.min(2, Math.floor(t))
        p = hel + klem((t - hel - 0.2) / 0.6)
        const i = Math.min(2, Math.floor(p))
        const l = punkter[i] + (punkter[i + 1] - punkter[i]) * (p - i)
        const q = sti.getPointAtLength(l)
        vandrer.style.left = `${q.x / 12}%`
        vandrer.style.top = `${(q.y / 260) * 100}%`
        gaaet.style.strokeDashoffset = `${laengde - l}`
      }
      const naaet = Math.round(p)
      ting.forEach((e, i) => e.classList.toggle('paa', i === naaet))
      stop.forEach((e, i) => e.classList.toggle('naaet', i <= p + 0.02))
    }
    let venter = false
    const senere = () => { if (!venter) { venter = true; requestAnimationFrame(() => { venter = false; flyt() }) } }
    addEventListener('scroll', () => { if (!enSkaerm.matches) senere(); else if (!foelger) iRo('tur', senere) }, { passive: true })
    addEventListener('resize', senere)
    flyt()
  }

  // En ret åbner som pop-up her på siden. Uden script fører linket til appen
  const pop = document.querySelector('.opskrift')
  if (pop?.showModal) {
    const q = (s) => pop.querySelector(s)
    const kort = [...document.querySelectorAll('.baand a, .retliste a')]
    const lav = (tag, klasse, tekst) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst) e.textContent = tekst; return e }
    const billede = (src, w, h) => { const e = lav('img'); e.alt = ''; e.width = w; e.height = h; e.src = src; return e }
    const tid = (m) => {
      if (m < 90) return `${m} min.`
      const t = Math.floor(m / 60)
      return `${t}${m % 60 ? '½' : ''} ${m > 119 ? 'timer' : 'time'}`
    }
    const visFane = delOp(pop, q('.ark'))
    let nr = 0
    const vis = (i) => {
      nr = (i + RETTER.length) % RETTER.length
      const r = RETTER[nr]
      const foto = q('.foto')
      foto.src = ROD + (r.tegning ?? `billeder/stor-${r.id}.webp`)
      foto.classList.toggle('tegning', !!r.tegning)
      foto.alt = r.navn
      q('#ret-navn').textContent = r.navn
      q('.under').textContent = r.under
      q('.fortalt').textContent = r.fortalt
      q('.til').textContent = `Til ${r.til} personer`
      const land = lav('li', '', r.land)
      if (r.flag) land.prepend(billede(`${ROD}billeder/flag/${r.flag}.svg`, 24, 18))
      q('.fakta').replaceChildren(land, lav('li', '', tid(r.min)), lav('li', '', `Ca. ${r.kr} kr. pr. person`))
      q('.ing').replaceChildren(...r.ing.map(([maengde, navn, ikon]) => {
        const li = lav('li')
        li.append(ikon ? billede(`${ROD}billeder/ing/${ikon}.webp`, 40, 40) : lav('i'), lav('span', '', navn), lav('b', '', maengde))
        return li
      }))
      q('.gang').replaceChildren(...r.trin.map((t) => lav('li', '', t)))
      const aabn = q('.bund .knap')
      aabn.dataset.app = kort[nr].dataset.app
      if (!computer) aabn.href = APP_ADRESSE + aabn.dataset.app
      for (const e of [q('.ark'), q('.lav')]) e.scrollTop = 0
    }
    kort.forEach((a, i) => {
      knap(a, () => {
        vis(i)
        visFane(0)
        pop.showModal()
        q('#ret-navn').focus({ preventScroll: true })
      })
    })
    const skift = (d) => {
      vis(nr + d)
      if (!ro) q('.ark').animate([{ opacity: 0, transform: `translateX(${d * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
    pop.querySelectorAll('[data-skift]').forEach((k) => k.addEventListener('click', () => skift(+k.dataset.skift)))
    pop.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') skift(1); if (e.key === 'ArrowLeft') skift(-1) })
    q('.luk').addEventListener('click', () => pop.close())
    // Et tryk uden for pop-uppet rammer selve dialogen
    pop.addEventListener('click', (e) => { if (e.target === pop) pop.close() })
  }

  // Retterne glider stille, indtil man rører dem
  const baand = document.querySelector('.baand')
  // På telefon er retterne store kort, man swiper sidelæns mellem. Flagene viser, hvor man er
  const kortvisning = matchMedia('(max-width: 600px)').matches
  if (baand && kortvisning && typeof RETTER !== 'undefined') {
    const kort = [...baand.querySelectorAll('li')]
    const flag = document.createElement('div')
    flag.className = 'flagraekke'
    flag.setAttribute('aria-hidden', 'true')
    kort.forEach((k, i) => {
      const r = RETTER[i]
      const t = r.min < 90 ? `${r.min} min.` : `${String(r.min / 60).replace('.', ',')} timer`
      k.querySelector('span').innerHTML = `<img src="billeder/flag/${r.flag}.svg" width="24" height="18" alt=""><span>${r.land}</span><i>${t}</i>`
      flag.insertAdjacentHTML('beforeend', `<img src="billeder/flag/${r.flag}.svg" width="24" height="18" alt="">`)
    })
    baand.after(flag)
    const midt = (k) => k.offsetLeft - (baand.clientWidth - k.offsetWidth) / 2
    let nu = -1, roert = false, ur
    const marker = () => {
      const n = kort.reduce((b, k, i) => (Math.abs(midt(k) - baand.scrollLeft) < Math.abs(midt(kort[b]) - baand.scrollLeft) ? i : b), 0)
      if (n === nu) return
      flag.children[nu]?.classList.remove('paa')
      flag.children[n].classList.add('paa')
      nu = n
    }
    baand.addEventListener('scroll', () => iRo('flag', marker), { passive: true })
    marker()
    // Kortene skifter selv, indtil man rører dem
    for (const h of ['pointerdown', 'touchstart', 'wheel', 'focusin']) baand.addEventListener(h, () => { roert = true }, { passive: true })
    if (!ro) {
      new IntersectionObserver(([e]) => {
        clearInterval(ur)
        if (e.isIntersecting) ur = setInterval(() => {
          if (roert || nu >= kort.length - 1) return clearInterval(ur)
          if (!ruller && !document.querySelector('dialog[open]')) baand.scrollTo({ left: midt(kort[nu + 1]), behavior: 'smooth' })
        }, 3200)
      }, { threshold: 0.7 }).observe(baand)
    }
  } else if (baand && !ro) {
    let stop = false, synlig = false, x = 0
    for (const h of ['pointerdown', 'pointerenter', 'wheel', 'focusin', 'touchstart']) baand.addEventListener(h, () => (stop = true), { passive: true })
    baand.addEventListener('pointerleave', () => { x = baand.scrollLeft; stop = false })
    const gled = () => {
      if (!synlig) return
      if (!stop && !ruller && !pop?.open) {
        x += 0.45
        if (x >= baand.scrollWidth - baand.clientWidth) x = 0
        baand.scrollLeft = x
      }
      requestAnimationFrame(gled)
    }
    const oeje = new IntersectionObserver(([e]) => { const foer = synlig; synlig = e.isIntersecting; if (synlig && !foer) gled() })
    oeje.observe(baand)
  }

  // Priserne kommer fra priser.js
  if (typeof PRISER !== 'undefined') {
    const { maaned, aar } = PRISER
    const tal = {
      maaned, aar,
      // Rundes til nærmeste 10 øre
      prmaaned: (Math.round(aar / 1.2) / 10).toLocaleString('da-DK', { minimumFractionDigits: 2 }),
      spar: Math.round((1 - aar / (maaned * 12)) * 100),
    }
    document.querySelectorAll('[data-pris]').forEach((e) => (e.textContent = tal[e.dataset.pris]))
  }

  // Spørgsmålene skifter svaret på skiltet
  const faner = [...document.querySelectorAll('.chips button')]
  const vaelg = (i) => faner.forEach((f, j) => {
    f.setAttribute('aria-selected', j === i)
    f.tabIndex = j === i ? 0 : -1
    document.getElementById(f.getAttribute('aria-controls')).classList.toggle('paa', j === i)
  })
  faner.forEach((f, i) => {
    f.addEventListener('click', () => vaelg(i))
    f.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!d) return
      const n = (i + d + faner.length) % faner.length
      vaelg(n)
      faner[n].focus()
    })
  })
  if (faner.length) vaelg(0)

  // Kontaktformularen sendes af server.js. Teksten bliver stående, hvis det ikke lykkes
  const form = document.querySelector('form')
  form?.addEventListener('submit', async (e) => {
    e.preventDefault()
    const kvittering = document.querySelector('#kvittering')
    const send = form.querySelector('button')
    send.disabled = true
    form.classList.remove('sendt')
    kvittering.textContent = 'Sender …'
    let r
    try {
      r = await fetch('api/kontakt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      const { ok, tekst } = await r.json()
      kvittering.textContent = tekst
      if (ok) {
        form.reset()
        // Postkortet får et stempel, når det er sendt
        form.classList.add('sendt')
        form.querySelector('.frimaerke img').src = ROD + 'billeder/haps/jubel.svg'
      }
    } catch {
      kvittering.textContent = r
        ? `Beskeden blev ikke sendt, fordi der er en fejl hos os. Din tekst står her endnu. (Fejl: ${r.status})`
        : 'Beskeden blev ikke sendt, fordi der ikke er forbindelse. Din tekst står her endnu.'
    }
    send.disabled = false
  })
}
