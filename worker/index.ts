interface Env {
  ASSETS: Fetcher
}

const proxyPrefix = '/api/v2ex'
const upstreamBase = 'https://www.v2ex.com/api'
const noStore = 'no-store'
const privateNoStore = 'private, no-store'
const allow = 'GET, OPTIONS'

const v1Routes = new Map<string, { ttl: number; query: readonly string[] }>([
  ['/topics/hot.json', { ttl: 60, query: [] }],
  ['/topics/latest.json', { ttl: 45, query: [] }],
  ['/topics/show.json', { ttl: 45, query: ['id', 'node_name', 'username'] }],
  ['/replies/show.json', { ttl: 30, query: ['topic_id', 'p'] }],
  ['/nodes/show.json', { ttl: 3600, query: ['id', 'name'] }],
  ['/nodes/all.json', { ttl: 86400, query: [] }],
  ['/members/show.json', { ttl: 600, query: ['id', 'username'] }],
])

const v2Paths = /^\/v2\/(?:notifications|member|token|nodes\/[a-z0-9_-]+(?:\/topics)?|topics\/[1-9]\d{0,15}(?:\/replies)?)$/i
const v2Paginated = /\/(?:topics|replies)$/
const numericValue = /^[1-9]\d{0,15}$/
const nameValue = /^[a-z0-9_-]{1,64}$/i

function jsonError(status: number, error: string, cacheControl: string, methods?: string) {
  const headers = new Headers({ 'Cache-Control': cacheControl })
  if (methods) headers.set('Allow', methods)
  return Response.json({ error }, { status, headers })
}

async function proxy(request: Request, url: URL, context: ExecutionContext) {
  const token = request.headers.get('X-V2EX-Token')
  const path = url.pathname.slice(proxyPrefix.length)
  const v1 = v1Routes.get(path)
  const v2 = v2Paths.test(path)
  const authenticated = token !== null || v2
  const cacheControl = authenticated ? privateNoStore : noStore

  if (request.method !== 'GET' && request.method !== 'OPTIONS') {
    return jsonError(405, 'Method not allowed', cacheControl, allow)
  }
  if (!v1 && !v2) return jsonError(404, 'Unknown V2EX endpoint', cacheControl)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { Allow: allow, 'Cache-Control': cacheControl } })
  }
  if ((v2 || token !== null) && !token) return jsonError(401, 'V2EX token required', cacheControl)

  const upstream = new URL(upstreamBase + path)
  const allowedQuery = v1?.query ?? (v2Paginated.test(path) ? ['p'] : [])
  for (const key of allowedQuery) {
    const values = url.searchParams.getAll(key)
    if (values.length === 0) continue
    const pattern = key === 'id' || key === 'topic_id' || key === 'p' ? numericValue : nameValue
    if (values.length !== 1 || !pattern.test(values[0])) {
      return jsonError(400, 'Invalid V2EX query parameter', cacheControl)
    }
    upstream.searchParams.set(key, values[0])
  }

  const ttl = authenticated ? undefined : v1?.ttl
  const cacheUrl = new URL(url.origin + proxyPrefix + path)
  cacheUrl.search = upstream.search
  const cacheKey = ttl ? new Request(cacheUrl) : undefined
  if (cacheKey) {
    const cached = await caches.default.match(cacheKey).catch(() => undefined)
    if (cached) {
      const headers = new Headers(cached.headers)
      headers.set('Cache-Control', noStore)
      return new Response(cached.body, { status: cached.status, headers })
    }
  }

  const outgoingHeaders = new Headers({ Accept: 'application/json' })
  if (token) outgoingHeaders.set('Authorization', `Bearer ${token}`)
  let upstreamResponse: Response
  try {
    upstreamResponse = await fetch(upstream, {
      headers: outgoingHeaders,
      redirect: 'manual',
      cache: 'no-store',
    })
  } catch {
    return jsonError(502, 'V2EX upstream unavailable', cacheControl)
  }

  const headers = new Headers({ 'Cache-Control': cacheControl, 'X-Content-Type-Options': 'nosniff' })
  for (const name of ['Content-Type', 'Retry-After', 'X-Rate-Limit-Limit', 'X-Rate-Limit-Remaining', 'X-Rate-Limit-Reset']) {
    const value = upstreamResponse.headers.get(name)
    if (value) headers.set(name, value)
  }
  if (upstreamResponse.status >= 300 && upstreamResponse.status < 400) {
    return jsonError(502, 'Unexpected V2EX upstream redirect', cacheControl)
  }

  // Serve upstream HTML as plain text on the app origin.
  if (headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    headers.set('Content-Type', 'text/plain; charset=utf-8')
  }
  const response = new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers,
  })

  if (cacheKey && ttl && response.status === 200 && headers.get('Content-Type') !== 'text/plain; charset=utf-8') {
    const copy = response.clone()
    copy.headers.set('Cache-Control', `public, max-age=${ttl}`)
    context.waitUntil(caches.default.put(cacheKey, copy).catch(() => undefined))
  }
  return response
}

export default {
  fetch(request, env, context) {
    const url = new URL(request.url)
    if (url.pathname === '/api/health') {
      if (request.method !== 'GET') return jsonError(405, 'Method not allowed', noStore, 'GET')
      return Response.json({ ok: true, service: 'v2ex-h5-worker' }, { headers: { 'Cache-Control': noStore } })
    }
    if (url.pathname.startsWith(proxyPrefix + '/')) return proxy(request, url, context)
    if (url.pathname.startsWith('/api/')) return jsonError(404, 'Unknown API endpoint', noStore)
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
