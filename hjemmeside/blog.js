// Prikken i indholdslisten følger det afsnit, man er nået til
{
  const links = [...document.querySelectorAll('.indholdsliste ol a')]
  const maal = links.map((a) => document.getElementById(a.hash.slice(1)))
  const marker = () => {
    let nu = -1
    maal.forEach((m, i) => { if (m.getBoundingClientRect().top < innerHeight * 0.35) nu = i })
    links.forEach((a, i) => { a.classList.toggle('laest', i < nu); if (i === nu) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current') })
  }
  if (links.length) { addEventListener('scroll', marker, { passive: true }); marker() }
}
