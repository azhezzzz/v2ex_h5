import DOMPurify from 'dompurify'

export function safeImageUrl(raw?: string): string | undefined {
  if (!raw) return undefined
  try {
    const url = new URL(raw, 'https://www.v2ex.com')
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch { return undefined }
}

export function sanitizeHtml(rendered?: string, text = ''): string {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/\r?\n/g, '<br>')
  const fragment = DOMPurify.sanitize(rendered || escaped, {
    RETURN_DOM_FRAGMENT: true, USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'],
    FORBID_ATTR: ['style', 'class', 'id', 'name', 'srcset'], ALLOW_DATA_ATTR: false,
  })
  if (!fragment) return ''
  fragment.querySelectorAll('img').forEach(image => {
    const src = safeImageUrl(image.getAttribute('src') ?? undefined)
    if (src) image.setAttribute('src', src)
    else image.removeAttribute('src')
    image.setAttribute('referrerpolicy', 'no-referrer')
    image.setAttribute('loading', 'lazy')
    image.setAttribute('decoding', 'async')
  })
  fragment.querySelectorAll('a').forEach(anchor => {
    const raw = anchor.getAttribute('href')
    anchor.removeAttribute('target')
    anchor.removeAttribute('data-internal-route')
    if (!raw) return
    try {
      const url = new URL(raw, 'https://www.v2ex.com')
      if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) {
        anchor.removeAttribute('href')
        return
      }
      const internal = /^https?:$/.test(url.protocol) && /^(www\.)?v2ex\.com$/.test(url.hostname)
        ? url.pathname.match(/^\/(t\/\d+|go\/[\w-]+)\/?$/) : null
      if (internal) {
        const path = `/${internal[1]}`
        anchor.setAttribute('data-internal-route', path)
        anchor.setAttribute('href', path)
      } else {
        anchor.setAttribute('href', url.href)
        anchor.setAttribute('target', '_blank')
        anchor.setAttribute('rel', 'noopener noreferrer')
      }
    } catch { anchor.removeAttribute('href') }
  })
  const container = document.createElement('div')
  container.append(fragment)
  return container.innerHTML
}
