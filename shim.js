// Stands in for the server of the example page: every answer is a saved file, nothing is sent anywhere.
(() => {
  const { role, now } = window.DEMO
  const Real = Date, off = now - Real.now()
  // The page stands on the day its answers were saved, whenever it is opened.
  window.Date = class extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + off) }
    static now() { return Real.now() + off }
  }
  try {
    if (localStorage.demoRole !== role) { localStorage.clear(); sessionStorage.clear(); localStorage.demoRole = role }
  } catch { /* a private window without storage */ }
  if (location.hash.length < 3 && window.DEMO.start) history.replaceState(null, '', window.DEMO.start)
  const real = window.fetch.bind(window), base = new URL(window.DEMO.data, document.baseURI).href
  const kept = new Map()      // what the visitor has arranged, until the page is left
  const reply = (status, body, etag) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...(etag ? { ETag: etag } : {}) } })
  const answers = real(base).then((r) => r.json())
  const file = async (key) => (await answers)[key]
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input, location.href)
    const at = url.pathname.indexOf('/api/')
    if (at < 0 || url.origin !== location.origin) return real(input, init)
    const method = (init.method ?? 'GET').toUpperCase(), path = url.pathname.slice(at + 4) + url.search
    if (method === 'GET') {
      if (kept.has(path)) return reply(200, kept.get(path), '"example"')
      const a = await file('GET ' + path)
      return a ? reply(a.s, a.b, a.e) : reply(404, { error: { code: 'example', message: 'This is not part of the example page.' } })
    }
    if (method === 'PUT' && /^\/(coaching\/view|layouts|settings)$/.test(path) && init.body) {
      const b = JSON.parse(init.body)
      kept.set(path, b)
      return reply(200, b, '"example"')
    }
    // Looks at the mailbox, which a page makes by itself: there is none, and nothing is new.
    if (method === 'POST' && /^\/coaching\/(exchange|more\/chat\/look)$/.test(path)) return reply(200, { changed: false, reached: true })
    const a = await file(method + ' ' + path + ' ' + (init.body ?? ''))
    return a ? reply(a.s, a.b, a.e) : reply(409, { error: { code: 'example', message: 'This is an example page, so this is not saved.' } })
  }
})()
