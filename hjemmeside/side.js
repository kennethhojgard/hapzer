// Bevægelse på siden. Alt indhold kan læses uden dette script.
{
  const ro = matchMedia('(prefers-reduced-motion: reduce)').matches
  const smal = matchMedia('(max-width: 860px)')
  const klem = (x) => Math.max(0, Math.min(1, x))
  document.documentElement.classList.add('js')

  // De fire skærme skifter selv, indtil man selv vælger
  const valg = [...document.querySelectorAll('.valg')]
  const billeder = [...document.querySelectorAll('.skaerme .tlf img')]
  if (valg.length) {
    let nu = 0
    const vis = (i) => {
      nu = i
      valg.forEach((v, j) => v.setAttribute('aria-pressed', j === i))
      billeder.forEach((b, j) => b.classList.toggle('paa', j === i))
    }
    let ur = ro ? 0 : setInterval(() => vis((nu + 1) % valg.length), 4200)
    valg.forEach((v, i) => v.addEventListener('click', () => { clearInterval(ur); vis(i) }))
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
    const flyt = () => {
      if (morgen) morgen.style.setProperty('--s', ro ? 0 : klem(scrollY / 600).toFixed(3))
      let p
      if (smal.matches) {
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
    addEventListener('scroll', senere, { passive: true })
    addEventListener('resize', senere)
    flyt()
  }

  // Retterne glider stille, indtil man rører dem
  const baand = document.querySelector('.baand')
  if (baand && !ro) {
    let stop = false, synlig = false, x = 0
    for (const h of ['pointerdown', 'pointerenter', 'wheel', 'focusin', 'touchstart']) baand.addEventListener(h, () => (stop = true), { passive: true })
    baand.addEventListener('pointerleave', () => { x = baand.scrollLeft; stop = false })
    const gled = () => {
      if (!synlig) return
      if (!stop) {
        x += 0.45
        if (x >= baand.scrollWidth - baand.clientWidth) x = 0
        baand.scrollLeft = x
      }
      requestAnimationFrame(gled)
    }
    const oeje = new IntersectionObserver(([e]) => { const foer = synlig; synlig = e.isIntersecting; if (synlig && !foer) gled() })
    oeje.observe(baand)
  }

  // Kontaktformularen er ikke koblet til endnu
  const form = document.querySelector('form')
  form?.addEventListener('submit', (e) => {
    e.preventDefault()
    document.querySelector('#kvittering').textContent = 'Dette er et udkast, så beskeden blev ikke sendt. Formularen bliver koblet til, før siden går i luften.'
  })
}
