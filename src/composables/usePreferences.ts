import { createGlobalState, StorageSerializers, usePreferredColorScheme, useStorage } from '@vueuse/core'
import { computed } from 'vue'

export const readingScales = [0.92, 1, 1.08, 1.16] as const
export const defaultApiBase = 'https://www.v2ex.com'
const legacyApiBase = '/api/v2ex'

type ApiBaseResult = { ok: true; value: string } | { ok: false; error: string }

export function normalizeApiBase(raw: string): ApiBaseResult {
  const value = raw.trim()
  if (!value) return { ok: true, value: defaultApiBase }
  if (/[?#]/.test(value)) return { ok: false, error: 'API 地址不能包含查询参数（?）或片段（#）。' }
  if (/[\\\s\u0000-\u001f\u007f-\u009f]/.test(value)) {
    return { ok: false, error: 'API 地址不能包含空白、反斜杠或控制字符。' }
  }
  if (value.startsWith('/') && !value.startsWith('//')) {
    const path = value.replace(/\/+$/, '').replace(/\/api$/, '')
    return { ok: true, value: path || '/' }
  }
  if (/^https?:\/\/[^/]/i.test(value)) {
    try {
      const url = new URL(value)
      if (url.username || url.password) return { ok: false, error: 'API 地址不能包含用户名或密码。' }
      return { ok: true, value: url.href.replace(/\/+$/, '').replace(/\/api$/, '') }
    } catch {
      return { ok: false, error: '请输入合法的完整 HTTP 或 HTTPS 地址。' }
    }
  }
  return { ok: false, error: '请输入以单个 / 开头的同源路径，或完整的 http://、https:// 地址。' }
}

export function buildV2exApiUrlWithBase(base: string, path: string) {
  const result = normalizeApiBase(base)
  if (!result.ok) throw new Error(result.error)
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\s#\u0000-\u001f\u007f-\u009f]/.test(path) ||
    path.split('?')[0]?.split('/').some(segment => /^(\.|%2e){1,2}$/i.test(segment))) {
    throw new Error('接口路径必须以单个 / 开头，且不能包含路径跳转。')
  }
  const apiPath = /^\/api(?:\/|\?|$)/.test(path) ? path : `/api${path}`
  return `${result.value === '/' ? '' : result.value}${apiPath}`
}

export const usePreferences = createGlobalState(() => {
  const theme = useStorage<'system' | 'light' | 'dark'>('theme', 'system')
  const readingScale = useStorage('readingScale', 1)
  // A missing key follows future defaults; only custom prefixes are persisted.
  const storedApiBase = useStorage<string | null>('apiBase', null, undefined, {
    writeDefaults: false, serializer: StorageSerializers.string, flush: 'sync',
  })
  const apiBase = computed({
    get: () => storedApiBase.value ?? defaultApiBase,
    set: (value: string) => {
      storedApiBase.value = value === defaultApiBase || value === legacyApiBase ? null : value
    },
  })
  if (storedApiBase.value === legacyApiBase || storedApiBase.value === defaultApiBase) {
    apiBase.value = defaultApiBase
  }
  const resolvedApiBase = computed(() => {
    if (apiBase.value === legacyApiBase) return defaultApiBase
    const result = normalizeApiBase(apiBase.value)
    return result.ok ? result.value : defaultApiBase
  })
  const isCustomApiBase = computed(() => resolvedApiBase.value !== defaultApiBase)
  function setApiBase(raw: string) {
    const result = normalizeApiBase(raw)
    if (result.ok) apiBase.value = result.value
    return result
  }
  function resetApiBase() { apiBase.value = defaultApiBase }
  function buildV2exApiUrl(path: string) {
    return buildV2exApiUrlWithBase(resolvedApiBase.value, path)
  }
  const systemTheme = usePreferredColorScheme()
  const effectiveTheme = computed(() => {
    if (theme.value === 'light' || theme.value === 'dark') return theme.value
    return systemTheme.value === 'dark' ? 'dark' : 'light'
  })

  return { theme, readingScale, effectiveTheme, apiBase, resolvedApiBase, isCustomApiBase,
    setApiBase, resetApiBase, buildV2exApiUrl }
})
