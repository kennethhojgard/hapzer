// Skærmene på Funktioner og Hjælp er små udgaver af appen, som man kan trykke rundt i.
// Hver skærm har fire tilstande, én pr. punkt i scenen (side.js sender hændelsen "punkt").
// Retterne kommer fra retter.js. Uden dette script viser siden almindelige billeder af appen.
{
  const ret = (id) => RETTER.find((r) => r.id === id)
  const ro = matchMedia('(prefers-reduced-motion: reduce)').matches
  const kort = (r) => r.navn.replace(/ med .*/, '').replace('Spaghetti al', 'Pasta al')
  const ikon = (navn) => `<img class="ik" src="billeder/ing/${navn}.webp" alt="" width="40" height="40">`
  const flag = (r) => `<img class="fl" src="billeder/flag/${r.flag}.svg" alt="${r.land}" width="24" height="18">`
  const foto = (r) => `<img src="billeder/ret-${r.id}.webp" alt="" width="400" height="400">`
  const top = (navn, under, billede) => `<header class="a-top" style="background-image:linear-gradient(90deg,rgba(19,58,29,.94) 45%,rgba(19,58,29,.25)),url(billeder/top-${billede}.webp)"><b>${navn}</b><small>${under}</small></header>`
  const piller = (navne, valgt, art) => `<div class="a-piller">${navne.map((n, i) => `<button type="button" data-${art}="${i}" aria-pressed="${i === valgt}">${n}</button>`).join('')}</div>`
  // Mens fingeren er nede, eller siden ruller, må intet tegnes om: ellers stopper Chrome et swipe (se side.js)
  const iRo = (fn) => { if (document.documentElement.classList.contains('ruller')) return setTimeout(() => iRo(fn), 150); fn() }
  const DAGE = ['Ma', 'Ti', 'On', 'To', 'Fr', 'Lø', 'Sø']

  // Hver skærm får sit felt (el) og giver en funktion tilbage, der viser et af de fire punkter.
  // data-knapperne bliver fanget ét sted, så felterne frit kan tegnes om
  const tryk = (el, valg) => el.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b || !el.contains(b)) return
    for (const [navn, vaerdi] of Object.entries(b.dataset)) valg[navn]?.(vaerdi, b)
  })

  const madplan = (el) => {
    const krav = [
      ['Højst 30 min', (r) => r.min <= 30],
      ['Uden skaldyr', (r) => !['gambas-al-ajillo', 'bo-luc-lac'].includes(r.id)],
      ['Uden svin', (r) => !['frikadeller', 'carnitas', 'coq-au-vin'].includes(r.id)],
    ]
    const temaer = [['Fisk', 'gambas-al-ajillo'], ['Pasta', 'pasta-al-pomodoro'], ['Uden kød', 'fattoush-halloumi'], ['Gryde', 'coq-au-vin']]
    let uge = ['bibimbap', 'gambas-al-ajillo', 'butter-chicken', 'frikadeller', 'pasta-al-pomodoro', 'carnitas', 'coq-au-vin']
    let punkt = 0, k = 0, nr = 0, tema = 0, ude = new Set([4])
    const dagkort = (r, maerke) => `<article class="a-ret"><div class="a-foto">${foto(r)}<span>${maerke}</span></div><h4>${r.navn}</h4><p class="a-fakta">${flag(r)}<span>${r.min} min</span><span class="gul">${r.kr} kr./pers.</span></p>${punkt === 0 ? '<button type="button" class="a-knap" data-byt>↻ Byt ret</button>' : ''}</article>`
    const tegn = () => {
      const hoved = top('Uge 53', '28. dec. – 3. jan.', 'kalender')
      if (punkt === 0) {
        const liste = RETTER.filter(krav[k][1])
        el.innerHTML = hoved + piller(krav.map((x) => x[0]), k, 'krav') + dagkort(liste[nr % liste.length], 'I aften')
      } else if (punkt === 1) {
        el.innerHTML = hoved + `<ul class="a-liste taet">${uge.map((id, i) => `<li><b class="a-dag">${DAGE[i]}</b>${flag(ret(id))}<span>${kort(ret(id))}</span></li>`).join('')}</ul><button type="button" class="a-knap" data-bland>↻ Ny uge</button>`
      } else if (punkt === 2) {
        el.innerHTML = hoved + piller(temaer.map((x) => x[0]), tema, 'tema') + dagkort(ret(temaer[tema][1]), 'Hver tirsdag')
      } else {
        el.innerHTML = hoved + `<ul class="a-liste">${uge.map((id, i) => `<li class="${ude.has(i) ? 'ude' : ''}"><button type="button" data-ude="${i}" aria-pressed="${ude.has(i)}"><b class="a-dag">${DAGE[i]}</b><span>${ude.has(i) ? 'Ude at spise' : i === 5 ? 'Fødselsdag 🇩🇰' : kort(ret(id))}</span><i>${ude.has(i) ? 'Ude' : 'Hjemme'}</i></button></li>`).join('')}</ul>`
      }
    }
    tryk(el, {
      krav: (i) => { k = +i; nr = 0; tegn() },
      byt: () => { nr++; tegn() },
      tema: (i) => { tema = +i; tegn() },
      ude: (i) => { ude.has(+i) ? ude.delete(+i) : ude.add(+i); tegn() },
      bland: () => { const alle = RETTER.map((r) => r.id).sort(() => Math.random() - 0.5); uge = alle.slice(0, 7); tegn() },
    })
    return (i) => { punkt = i; tegn() }
  }

  const opskrift = (el) => {
    const g = ret('gambas-al-ajillo')
    // Fra appens sæsonkort for retten: hvor stor en del af de danske råvarer der er i sæson, måned for måned
    const SAESON = [.5, .5, .5, .5, .5, 1, 1, 1, 1, .5, .5, .5]
    const soeg = [['Kylling', (r) => r.ing.some((x) => /^Kylling/.test(x[1]))], ['Under 30 min', (r) => r.min < 30], ['Asien', (r) => ['kr', 'vn', 'in', 'jp'].includes(r.flag)], ['Tomat', (r) => r.ing.some((x) => /tomat/i.test(x[1]))]]
    let punkt = 0, pers = 4, s = 0, hjerter = new Set([0])
    const maengde = (t) => t.replace(/^[\d,]+/, (n) => {
      const x = parseFloat(n.replace(',', '.')) * pers / 4
      return String(x >= 20 ? Math.round(x / 10) * 10 : Math.round(x * 2) / 2).replace('.', ',')
    })
    const hoved = (h) => `<div class="a-hero ${h || ''}">${foto(g)}<b>Gambas al ajillo</b></div>`
    const tegn = () => {
      if (punkt === 0) {
        el.innerHTML = hoved() + `<div class="a-antal"><b>Ingredienser</b><span><button type="button" data-pers="-1" aria-label="Færre personer">−</button>${pers} pers.<button type="button" data-pers="1" aria-label="Flere personer">+</button></span></div><ul class="a-liste">${g.ing.slice(0, 6).map(([m, n, i]) => `<li>${ikon(i)}<b class="a-m">${maengde(m)}</b><span>${n}</span></li>`).join('')}</ul>`
      } else if (punkt === 1) {
        el.innerHTML = hoved() + `<section class="a-boks"><h4>I sæson</h4><p>Bedst i <b>juni–september</b>, når tomat er i dansk sæson.</p><div class="a-aar">${SAESON.map((v, i) => `<span class="${v === 1 ? 'bedst' : ''}${i === new Date().getMonth() ? ' nu' : ''}"><i style="--v:${v}"></i>${'JFMAMJJASOND'[i]}</span>`).join('')}</div></section>`
      } else if (punkt === 2) {
        const fundet = RETTER.filter(soeg[s][1])
        el.innerHTML = top('Opskrifter', 'Over 700 retter', 'opskrifter') + piller(soeg.map((x) => x[0]), s, 'soeg') + `<div class="a-gitter">${fundet.slice(0, 4).map((r) => `<figure>${foto(r)}<figcaption>${kort(r)}</figcaption></figure>`).join('')}</div>`
      } else {
        el.innerHTML = top('Favoritter', 'Jeres egne og de bedste', 'opskrifter') + `<ul class="a-liste store">${[['Mormors frikadeller', 'frikadeller', 'Jeres egen'], ['Fredagstacos', 'carnitas', 'Jeres egen'], ['Butter chicken', 'butter-chicken', 'Indien'], ['Bibimbap', 'bibimbap', 'Korea']].map(([n, id, u], i) => `<li>${foto(ret(id))}<span><b>${n}</b><small>${u}</small></span><button type="button" class="a-hjerte" data-hjerte="${i}" aria-pressed="${hjerter.has(i)}" aria-label="Favorit: ${n}">♥</button></li>`).join('')}</ul>`
      }
    }
    tryk(el, {
      pers: (d) => { pers = Math.max(1, Math.min(12, pers + +d)); tegn() },
      soeg: (i) => { s = +i; tegn() },
      hjerte: (i) => { hjerter.has(+i) ? hjerter.delete(+i) : hjerter.add(+i); tegn() },
    })
    return (i) => { punkt = i; tegn() }
  }

  const tilbered = (el, scene) => {
    const g = ret('gambas-al-ajillo')
    const brugt = [[0], [2, 1, 3], [0, 4], [5, 6], [7, 8, 9, 10]]
    let punkt = 0, trin = 0, rest = true, ur = null, tid = 0, slut = false
    const SEK = 180
    const klok = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
    const stop = () => { clearInterval(ur); ur = null; slut = false }
    const ring = () => `<div class="a-ur${slut ? ' slut' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="gaar" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${slut ? 0 : 100 - tid / SEK * 100}"/></svg><span><small>${slut ? 'Færdig' : 'Timer'}</small><b>${klok(tid)}</b></span><button type="button" data-stop>${slut ? 'Sluk' : 'Stop'}</button></div>`
    const start = () => {
      stop()
      tid = SEK
      // Demoen tæller hurtigere end i appen, så man kan nå at se uret ringe
      ur = setInterval(() => {
        if (document.documentElement.classList.contains('ruller')) return
        tid = Math.max(0, tid - 1)
        if (!tid) { clearInterval(ur); slut = true; tegn(); return }
        const felt = el.querySelector('.a-ur')
        if (!felt) return
        felt.querySelector('b').textContent = klok(tid)
        felt.querySelector('.gaar').setAttribute('stroke-dashoffset', 100 - tid / SEK * 100)
      }, 50)
    }
    const tegn = () => {
      if (punkt === 3) {
        el.innerHTML = `<div class="a-hoved"><i>×</i><b>Klar</b></div><div class="a-bar"><span style="width:0"></span></div><article class="a-trin a-start"><small>Det skal du bruge</small><h4>Kyllingesuppe med porre og perlebyg</h4><p>Har I rester af kylling?</p><div class="a-to"><button type="button" data-rest="1" aria-pressed="${rest}">Ja, rester</button><button type="button" data-rest="" aria-pressed="${!rest}">Nej, fra bunden</button></div><ul class="a-liste"><li>${ikon('kyllingebryst')}<b class="a-m">300 g</b><span>${rest ? 'Rester af kylling' : 'Kylling'}</span></li><li>${ikon('guleroedder')}<b class="a-m">3</b><span>Gulerødder</span></li></ul><p class="a-tip">${rest ? 'Kødet skal bare varmes i suppen.' : 'Et ekstra trin er lagt ind først: Steg kyllingen i 12 min.'}</p></article>`
        return
      }
      const sidst = trin === g.trin.length
      el.innerHTML = `<div class="a-hoved"><i>×</i><b>${trin ? `${trin} af ${g.trin.length}` : 'Klar'}</b></div><div class="a-bar"><span style="width:${trin / g.trin.length * 100}%"></span></div>` + (trin
        ? `<article class="a-trin a-ind"><small>Trin ${trin}</small><p class="a-tekst">${g.trin[trin - 1].replace(' Krydr med salt.', '').replace(' hele vejen igennem', '')}</p>${trin === 3 ? (ur || slut ? ring() : '<button type="button" class="a-knap lys" data-ur>⏱ Start 3 min</button>') : `<ul class="a-brug">${brugt[trin - 1].slice(0, 3).map((n) => `<li>${ikon(g.ing[n][2])}${g.ing[n][0]} ${g.ing[n][1].toLowerCase()}</li>`).join('')}</ul>`}</article>`
        : `<article class="a-trin a-start"><small>Det skal du bruge · 4 pers.</small><ul class="a-liste">${g.ing.slice(0, 7).map(([m, n, i]) => `<li>${ikon(i)}<b class="a-m">${m}</b><span>${n}</span></li>`).join('')}</ul></article>`)
        + `<footer class="a-ned"><button type="button" data-gaa="-1"${trin ? '' : ' disabled'}>Tilbage</button><button type="button" data-gaa="1">${!trin ? 'Start' : sidst ? 'Velbekomme ✓' : 'Næste'}</button></footer>`
    }
    tryk(el, {
      gaa: (d) => {
        trin = trin + +d > g.trin.length ? 0 : Math.max(0, trin + +d)
        punkt = !trin ? 0 : trin === 3 ? 2 : 1
        if (trin !== 3) stop()
        scene.marker?.(punkt)
        tegn()
      },
      ur: () => { start(); tegn() },
      stop: () => { stop(); tegn() },
      rest: (v) => { rest = !!v; tegn() },
    })
    return (i) => {
      punkt = i
      stop()
      trin = [0, 1, 3, 0][i]
      if (i === 2) start()
      tegn()
    }
  }

  const indkob = (el) => {
    const varer = [['Tomater', '6 stk.', 'tomat'], ['Persille', '1 bundt', 'persille'], ['Champignon', '250 g', 'champignon'], ['Kyllingelår', '8 stk.', 'kyllingelaar'], ['Mælk', '1 l', 'maelk'], ['Smør', '1 pk.', 'smoer'], ['Ris', '300 g', 'ris']]
    const hjemme = [['Olivenolie', 'olivenolie'], ['Hvidløg', 'hvidloeg'], ['Mel', 'mel'], ['Sukker', 'sukker'], ['Karry', 'karry']]
    const tilbud = [['Champignon', '250 g', 'champignon'], ['Smør', '200 g', 'smoer'], ['Kyllingelår', '1 kg', 'kyllingelaar']]
    const basis = [['Mælk', 'maelk'], ['Æg', 'aeg'], ['Smør', 'smoer'], ['Kartofler', 'kartofler'], ['Løg', 'loeg']]
    let punkt = 0, taget = new Set(), mangler = new Set(), valgt = new Set(), fast = new Set([0, 1]), ure = []
    const boks = (navn, i, paa, art, side) => `<li class="${paa ? 'taget' : ''}"><button type="button" data-${art}="${i}" aria-pressed="${paa}"><i class="a-kryds"></i>${ikon(navn[2] || navn[1])}<span>${navn[0]}</span><small>${side}</small></button></li>`
    const tegn = () => {
      if (punkt === 0) el.innerHTML = top('Indkøb', `${taget.size} af ${varer.length} i kurven`, 'indkob') + `<ul class="a-liste">${varer.map((v, i) => boks(v, i, taget.has(i), 'tag', v[1])).join('')}</ul>`
      else if (punkt === 1) el.innerHTML = top('Har I derhjemme', `${hjemme.length - mangler.size} varer sprunget over`, 'indkob') + `<p class="a-hint">Mangler der noget? Tryk på det.</p><ul class="a-liste">${hjemme.map((v, i) => `<li><button type="button" data-mangler="${i}" aria-pressed="${mangler.has(i)}">${ikon(v[1])}<span>${v[0]}</span><small class="${mangler.has(i) ? 'koeb' : 'har'}">${mangler.has(i) ? 'På listen' : 'Har I'}</small></button></li>`).join('')}</ul>`
      else if (punkt === 2) el.innerHTML = top('Ugens tilbud', 'Det, der er på jeres liste', 'indkob') + `<ul class="a-liste store">${tilbud.map((v, i) => `<li>${ikon(v[2])}<span><b>${v[0]}</b><small>${v[1]}</small></span><button type="button" class="a-vaelg" data-tilbud="${i}" aria-pressed="${valgt.has(i)}">${valgt.has(i) ? 'Valgt ✓' : 'Vælg'}</button></li>`).join('')}</ul><p class="a-hint">${valgt.size ? `${valgt.size} tilbud er sat på listen.` : 'Vælg dem, I vil gå efter.'}</p>`
      else el.innerHTML = top('Basisvarer', `${fast.size} kommer med hver uge`, 'indkob') + `<ul class="a-liste">${basis.map((v, i) => `<li><button type="button" role="switch" aria-checked="${fast.has(i)}" data-fast="${i}">${ikon(v[1])}<span>${v[0]}</span><i class="a-knop"></i></button></li>`).join('')}</ul>`
    }
    const skift = (m, i) => { m.has(+i) ? m.delete(+i) : m.add(+i); tegn() }
    const ryd = () => { ure.forEach(clearTimeout); ure = [] }
    tryk(el, { tag: (i) => { ryd(); skift(taget, i) }, mangler: (i) => skift(mangler, i), tilbud: (i) => skift(valgt, i), fast: (i) => skift(fast, i) })
    return (i, igang) => {
      punkt = i
      ryd()
      if (i === 0) taget = new Set()
      tegn()
      // Varerne bliver krydset af én efter én, som når en anden i husstanden handler
      if (i === 0 && igang) [0, 1, 3].forEach((n, k) => ure.push(setTimeout(() => iRo(() => { if (ure.length) { taget.add(n); tegn() } }), 900 + k * 900)))
    }
  }

  const derhjemme = (el) => {
    const steder = [
      ['Køleskab', [['Mælk', 'maelk'], ['Smør', 'smoer'], ['Æg', 'aeg'], ['Yoghurt', 'yoghurt'], ['Gulerødder', 'guleroedder'], ['Parmesan', 'parmesan'], ['Halloumi', 'halloumi']]],
      ['Fryser', [['Naan', 'naan'], ['Kyllingelår', 'kyllingelaar'], ['Tigerrejer', 'tigerrejer'], ['Spinat', 'spinat']]],
      ['Skab', [['Ris', 'ris'], ['Spaghetti', 'spaghetti'], ['Linser', 'linser'], ['Kikærter', 'kikaerter'], ['Passata', 'passata'], ['Honning', 'honning']]],
    ].map(([n, v]) => [n, v.slice()])
    const har = [['Kylling', /^Kylling/, 'kyllingelaar'], ['Æg', /^Æg$/, 'aeg'], ['Tomat', /tomat/i, 'tomat'], ['Ris', /^(Ris|Jasminris)$/, 'ris'], ['Gulerod', /^Gulerod|^Gulerød/, 'guleroedder'], ['Agurk', /^Agurk/, 'agurk']]
    let frys = [['Tigerrejer', '4 mdr.', 'tigerrejer', 1], ['Kyllingelår', '7 uger', 'kyllingelaar', .5], ['Spinat', '3 uger', 'spinat', .25], ['Naan', '5 dage', 'naan', .08]]
    const rester = [['Kylling', 'kyllingebryst', ['Kyllingesuppe med perlebyg', 'Fyldte pitabrød', 'Kylling og ris på pande']], ['Kartofler', 'kartofler', ['Biksemad', 'Kartoffelomelet', 'Lun kartoffelsalat']], ['Ris', 'ris', ['Stegte ris med æg', 'Risfrikadeller', 'Bibimbap']]]
    let punkt = 0, sted = 0, valgt = new Set([0]), r = 0
    const tegn = () => {
      if (punkt === 0) el.innerHTML = top('Derhjemme', 'Tryk, når noget slipper op', 'indkob') + piller(steder.map(([n, v]) => `${n} (${v.length})`), sted, 'sted') + `<div class="a-varer">${steder[sted][1].map((v, i) => `<button type="button" data-vaek="${i}" aria-label="${v[0]} er sluppet op">${ikon(v[1])}${v[0]}</button>`).join('') || '<p class="a-hint">Her er tomt.</p>'}</div>`
      else if (punkt === 1) {
        const v = [...valgt]
        const fundet = RETTER.map((x) => [v.filter((n) => x.ing.some((y) => har[n][1].test(y[1]))).length, x]).filter((x) => x[0]).sort((a, b) => b[0] - a[0])
        el.innerHTML = top('Hvad har I?', `${fundet.length} af de viste retter passer`, 'opskrifter') + `<div class="a-varer">${har.map((h, i) => `<button type="button" data-har="${i}" aria-pressed="${valgt.has(i)}">${ikon(h[2])}${h[0]}</button>`).join('')}</div><ul class="a-liste store">${fundet.slice(0, 3).map(([n, x]) => `<li>${foto(x)}<span><b>${kort(x)}</b><small>Bruger ${n} af ${v.length}</small></span></li>`).join('') || '<li><span>Vælg mindst én vare.</span></li>'}</ul>`
      } else if (punkt === 2) el.innerHTML = top('I fryseren', 'Det ældste først', 'indkob') + `<ul class="a-liste store">${frys.map((v, i) => `<li>${ikon(v[2])}<span><b>${v[0]}</b><em style="--v:${v[3]}" class="${v[3] === 1 ? 'gammel' : ''}"></em><small>${v[1]}${v[3] === 1 ? ', brug snart' : ''}</small></span><button type="button" class="a-vaelg" data-brug="${i}">Brugt</button></li>`).join('') || '<li><span>Fryseren er tom.</span></li>'}</ul>`
      else el.innerHTML = top('Rester', 'Hvad blev der til overs?', 'opskrifter') + piller(rester.map((x) => x[0]), r, 'til') + `<ul class="a-liste store">${rester[r][2].map((n) => `<li>${ikon(rester[r][1])}<span><b>${n}</b><small>Med rester af ${rester[r][0].toLowerCase()}</small></span></li>`).join('')}</ul>`
    }
    const alt = frys
    tryk(el, {
      sted: (i) => { sted = +i; tegn() },
      vaek: (i) => { steder[sted][1].splice(i, 1); tegn() },
      har: (i) => { valgt.has(+i) ? valgt.delete(+i) : valgt.add(+i); tegn() },
      brug: (i) => { frys = frys.filter((_, n) => n !== +i); tegn() },
      til: (i) => { r = +i; tegn() },
    })
    return (i) => { punkt = i; if (i === 2) frys = alt; tegn() }
  }

  const budget = (el) => {
    const PLAN = 600
    const retter = ['coq-au-vin', 'carnitas', 'butter-chicken', 'frikadeller', 'pasta-al-pomodoro']
    const uger = [['49', 540], ['50', 610], ['51', 480], ['52', 720], ['53', 600]]
    const mdr = [['Aug', 2300], ['Sep', 2150], ['Okt', 2420], ['Nov', 2210], ['Dec', 2690]]
    let punkt = 0, max = 650, med = new Set(retter), scan = 0, periode = 0, ur
    const linje = (n, kr, af, f) => `<p class="a-kr"><span>${n}</span><b>${kr} kr.</b></p><div class="a-bar ${kr > af ? 'over' : f || ''}"><span style="width:${Math.min(100, kr / af * 100)}%"></span></div>`
    const tegn = () => {
      const hoved = (u) => top('Budget', u, 'budget')
      if (punkt === 0) {
        const rest = max - PLAN
        el.innerHTML = hoved('Uge 53') + `<section class="a-boks"><div class="a-antal"><b>Pr. uge</b><span><button type="button" data-max="-50" aria-label="Sæt budgettet ned">−</button>${max} kr.<button type="button" data-max="50" aria-label="Sæt budgettet op">+</button></span></div>${linje('Madplanen', PLAN, max)}<p class="a-svar ${rest < 0 ? 'over' : ''}">${rest < 0 ? `${-rest} kr. for meget` : `${rest} kr. tilbage`}</p></section>`
      } else if (punkt === 1) {
        const sum = [...med].reduce((s, id) => s + ret(id).kr * 4, 0)
        el.innerHTML = hoved(`${med.size} retter til 4: ${sum} kr.`) + `<ul class="a-liste">${retter.map((id) => `<li class="${med.has(id) ? '' : 'fra'}"><button type="button" data-ret="${id}" aria-pressed="${med.has(id)}"><i class="a-kryds"></i><span>${kort(ret(id))}</span><small>${ret(id).kr * 4} kr.</small></button></li>`).join('')}</ul>`
      } else if (punkt === 2) {
        el.innerHTML = hoved('Kvitteringer') + `<div class="a-bon ${['', 'scanner', 'faerdig'][scan]}"><b>KVITTERING</b>${[['Tomater', '18,00'], ['Kyllingelår', '45,00'], ['Mælk', '13,50'], ['Ris', '16,50']].map(([a, b]) => `<p><span>${a}</span>${b}</p>`).join('')}<p class="i-alt"><span>I alt</span>93,00</p></div><button type="button" class="a-knap" data-scan>${['Scan kvittering', 'Læser …', '93 kr. er lagt til ✓'][scan]}</button>`
      } else {
        const d = periode ? mdr : uger, h = Math.max(...d.map((x) => x[1]))
        el.innerHTML = hoved('Forbrug') + piller(['Uger', 'Måneder'], periode, 'periode') + `<section class="a-boks a-soejler">${d.map(([n, v], i) => `<span class="${i === 4 ? 'nu' : ''}"><small>${v}</small><i style="height:${v / h * 7}em"></i>${n}</span>`).join('')}</section>`
      }
    }
    tryk(el, {
      max: (d) => { max = Math.max(300, Math.min(1500, max + +d)); tegn() },
      ret: (id) => { med.has(id) ? med.delete(id) : med.add(id); tegn() },
      scan: () => {
        if (scan === 1) return
        scan = scan ? 0 : 1
        tegn()
        clearTimeout(ur)
        if (scan) ur = setTimeout(() => iRo(() => { if (scan === 1) { scan = 2; tegn() } }), ro ? 300 : 1500)
      },
      periode: (i) => { periode = +i; tegn() },
    })
    return (i) => { punkt = i; clearTimeout(ur); scan = 0; tegn() }
  }

  // Hjælp-siden: de fire trin fra ny konto til indkøbsliste. Den grønne knap fører videre til næste trin
  const start = (el, scene) => {
    const personer = [['Voksen', new Set(), new Set([1])], ['Barn, 6 år', new Set([0]), new Set([0])]]
    const kanIkkeFaa = ['Nødder', 'Mælk', 'Gluten', 'Skaldyr']
    const kanIkkeLide = [['Champignon', 'champignon'], ['Oliven', 'oliven']]
    const varer = [['Kyllingelår', '1 kg', 'kyllingelaar'], ['Tomater', '6 stk.', 'tomat'], ['Persille', '1 bundt', 'persille'], ['Spaghetti', '500 g', 'spaghetti'], ['Ris', '300 g', 'ris'], ['Løg', '4 stk.', 'loeg']]
    let uge = ['bibimbap', 'gambas-al-ajillo', 'butter-chicken', 'frikadeller', 'pasta-al-pomodoro']
    let punkt = 0, konto = false, p = 0, hentet = false, taget = new Set()
    const piller = (navne, valgt, art) => `<div class="a-varer">${navne.map((n, i) => `<button type="button" data-${art}="${i}" aria-pressed="${valgt.has(i)}">${Array.isArray(n) ? ikon(n[1]) + n[0] : `<i></i>${n}`}</button>`).join('')}</div>`
    const tegn = () => {
      if (punkt === 0 && !konto) el.innerHTML = top('Hapzer', 'Ugens aftensmad, planlagt', 'kalender') + '<section class="a-boks a-konto"><button type="button" class="a-knap lys" data-opret>Fortsæt med Google</button><small>eller med e-mail</small><p class="a-felt">Dit navn</p><p class="a-felt">E-mail</p><p class="a-felt">Adgangskode</p><button type="button" class="a-knap" data-opret>Opret konto</button></section>'
      else if (punkt === 0) el.innerHTML = top('Jeres husstand', 'Kun jer kan se den', 'kalender') + '<section class="a-boks a-konto a-ind"><h4>Opret ny husstand</h4><p class="a-felt fyldt">Familien Hansen</p><button type="button" class="a-knap" data-til="1">Opret husstand</button></section><section class="a-boks a-konto a-ind"><h4>Har I en kode?</h4><p>Så er en anden i familien allerede i gang.</p><button type="button" class="a-knap lys" data-til="1">Deltag med kode</button></section>'
      else if (punkt === 1) el.innerHTML = top('Hvem spiser med?', 'Det husker Hapzer hver uge', 'opskrifter') + `<div class="a-piller">${personer.map((x, i) => `<button type="button" data-person="${i}" aria-pressed="${i === p}">${x[0]}</button>`).join('')}</div><section class="a-boks"><h4>Allergier</h4>${piller(kanIkkeFaa, personer[p][1], 'allergi')}<h4>Kan ikke lide</h4>${piller(kanIkkeLide, personer[p][2], 'lide')}</section><button type="button" class="a-knap" data-til="2">Gem</button>`
      else if (punkt === 2) el.innerHTML = top('Uge 53', 'Tryk på en ret for at skifte den', 'kalender') + `<ul class="a-liste store">${uge.map((id, i) => `<li><button type="button" data-byt="${i}"><b class="a-dag">${DAGE[i]}</b>${foto(ret(id))}<span>${kort(ret(id))}</span><i>↻</i></button></li>`).join('')}</ul><button type="button" class="a-knap" data-til="3">Den er god</button>`
      else if (!hentet) el.innerHTML = top('Indkøb', 'Listen er tom', 'indkob') + '<section class="a-boks a-konto"><h4>Skal vi skrive listen?</h4><p>Alle ingredienser fra ugens madplan bliver samlet og sorteret.</p><button type="button" class="a-knap" data-hent>↻ Fra madplan</button></section>'
      else el.innerHTML = top('Indkøb', taget.size === varer.length ? 'Så er I klar til ugen!' : `${taget.size} af ${varer.length} i kurven`, 'indkob') + `<ul class="a-liste">${varer.map((v, i) => `<li class="${taget.has(i) ? 'taget' : ''}"><button type="button" data-tag="${i}" aria-pressed="${taget.has(i)}"><i class="a-kryds"></i>${ikon(v[2])}<span>${v[0]}</span><small>${v[1]}</small></button></li>`).join('')}</ul>`
    }
    const skift = (m, i) => { m.has(+i) ? m.delete(+i) : m.add(+i); tegn() }
    tryk(el, {
      opret: () => { konto = true; tegn() },
      til: (i) => { punkt = +i; scene.marker?.(punkt); tegn() },
      person: (i) => { p = +i; tegn() },
      allergi: (i) => skift(personer[p][1], i),
      lide: (i) => skift(personer[p][2], i),
      byt: (i) => { const andre = RETTER.map((x) => x.id).filter((id) => !uge.includes(id)); uge[i] = andre[Math.floor(Math.random() * andre.length)]; tegn() },
      hent: () => { hentet = true; tegn(); el.querySelector('.a-liste').classList.add('kommer') },
      tag: (i) => skift(taget, i),
    })
    return (i) => { punkt = i; konto = false; hentet = false; taget = new Set(); tegn() }
  }

  const SKAERME = { madplan, opskrift, tilbered, indkob, derhjemme, budget, start }
  document.querySelectorAll('.scene:has(.tlf)').forEach((scene) => {
    const tlf = scene.querySelector('.tlf')
    const billede = tlf.querySelector('img')
    const el = document.createElement('div')
    el.className = 'app'
    el.setAttribute('role', 'group')
    el.setAttribute('aria-label', `Prøv: ${billede.alt}`)
    const vis = SKAERME[billede.dataset.skaerm ?? billede.getAttribute('src').match(/skaerm-(\w+)/)[1]](el, scene)
    billede.replaceWith(el)
    tlf.classList.add('levende')
    let punkt = 0, set = false
    scene.addEventListener('punkt', (e) => { punkt = e.detail; set = true; vis(punkt, true) })
    vis(0, false)
    // Det, der sker af sig selv, begynder først, når man kan se skærmen
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); iRo(() => { if (!set) { set = true; if (punkt === 0) vis(0, true) } }) } }, { threshold: .5 }).observe(tlf)
  })
}
