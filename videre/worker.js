// Samme side og samme spørgsmål i adressen, bare på hapzer.dk.
// 302 og ikke 301: browsere husker en 301 for altid, og hapzer.app kan få sin egen side en dag
export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url)
    return new Response(null, { status: 302, headers: { Location: `https://hapzer.dk${pathname}${search}` } })
  },
}
