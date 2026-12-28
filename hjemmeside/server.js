// Kører hos Cloudflare. Sender kontaktformularen som mail og gemmer intet.
const svar = (status, tekst) => Response.json({ ok: status === 200, tekst }, { status, headers: { 'Cache-Control': 'no-store' } })
const PROEV_IGEN = 'Beskeden blev ikke sendt. Prøv igen om lidt.'

async function kontakt(request, env) {
  const { origin, hostname } = new URL(request.url)
  if (request.method !== 'POST') return svar(405, 'Brug formularen på siden.')
  if (request.headers.get('Origin') !== origin) return svar(403, PROEV_IGEN)
  if (Number(request.headers.get('Content-Length')) > 40000) return svar(413, 'Beskeden er for lang.')

  let felter
  try {
    felter = await request.json()
  } catch {
    return svar(400, PROEV_IGEN)
  }
  const tekst = (navn) => (typeof felter?.[navn] === 'string' ? felter[navn].trim() : '')
  // Feltet er skjult på siden, så kun robotter udfylder det
  if (tekst('hjemmeside')) return svar(200, 'Tak for din besked.')

  // Linjeskift må ikke komme med i mailens emne
  const navn = tekst('navn').replace(/\s+/g, ' ')
  const mail = tekst('mail')
  const besked = tekst('besked')
  if (!navn || navn.length > 100) return svar(400, 'Skriv dit navn, højst 100 tegn.')
  if (mail.length > 254 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(mail)) return svar(400, 'Mailadressen ser ikke rigtig ud.')
  if (!besked || besked.length > 5000) return svar(400, 'Skriv en besked, højst 5000 tegn.')

  const { success } = await env.GRAENSE.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'ukendt' })
  if (!success) return svar(429, 'Du har sendt flere beskeder lige efter hinanden. Vent et minut, og prøv igen.')

  try {
    await env.POST.send({
      from: { email: `kontakt@${hostname.replace(/^www\./, '')}`, name: 'Hapzer kontakt' },
      to: env.MODTAGER,
      replyTo: mail,
      subject: `Hapzer: besked fra ${navn}`,
      text: `${besked}\n\nFra: ${navn}\nMail: ${mail}`,
    })
  } catch (fejl) {
    // Kun fejlkoden, så hverken adresser eller beskeder havner i loggen
    console.error('Kontaktformular:', fejl.code ?? fejl.name)
    return svar(502, PROEV_IGEN)
  }
  return svar(200, 'Tak for din besked. Vi svarer på mail.')
}

export default {
  fetch(request, env) {
    return new URL(request.url).pathname === '/api/kontakt' ? kontakt(request, env) : env.ASSETS.fetch(request)
  },
}
