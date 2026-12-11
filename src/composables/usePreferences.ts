import { createGlobalState, usePreferredColorScheme, useStorage } from '@vueuse/core'
import { computed } from 'vue'

export const readingScales = [0.92, 1, 1.08, 1.16] as const
export const defaultApiBase = '/api/v2ex'

type ApiBaseResult = { ok: true; value: string } | { ok: false; error: string }

export function normalizeApiBase(raw: string): ApiBaseResult {
  const value = raw.trim()
  if (!value) return { ok: true, value: defaultApiBase }
  if (/[?#]/.test(value)) return { ok: false, error: 'API 地址不能包含查询参数（?）或片段（#）。' }
  if (/[\\\s\u0000-\u001f\u007f]/.test(value)) {
    return { ok: false, error: 'API 地址不能包含空白、反斜杠或控制字符。' }
  }
  if (value.startsWith('/') && !value.startsWith('//')) {
    const path = value.replace(/\/+$/, '')
    return path ? { ok: true, value: path } : { ok: false, error: '请填写完整的 API 路径，不能只填写 /。' }
  }
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value)
      if (url.username || url.password) return { ok: false, error: 'API 地址不能包含用户名或密码。' }
      return { ok: true, value: url.href.replace(/\/+$/, '') }
    } catch {
      return { ok: false, error: '请输入合法的完整 HTTP 或 HTTPS 地址。' }
    }
  }
  return { ok: false, error: '请输入以单个 / 开头的同源路径，或完整的 http://、https:// 地址。' }
}

export const usePreferences = createGlobalState(() => {
  const theme = useStorage<'system' | 'light' | 'dark'>('theme', 'system')
  const readingScale = useStorage('readingScale', 1)
  const apiBase = useStorage('apiBase', defaultApiBase)
  const resolvedApiBase = computed(() => {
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
    if (!path.startsWith('/') || path.startsWith('//') || /[\\\s#]/.test(path) ||
      path.split('?')[0]?.split('/').some(segment => /^(\.|%2e){1,2}$/i.test(segment))) {
      throw new Error('接口路径必须以单个 / 开头，且不能包含路径跳转。')
    }
    return `${resolvedApiBase.value}${path}`
  }
  const systemTheme = usePreferredColorScheme()
  const effectiveTheme = computed(() => {
    if (theme.value === 'light' || theme.value === 'dark') return theme.value
    return systemTheme.value === 'dark' ? 'dark' : 'light'
  })

  return { theme, readingScale, effectiveTheme, apiBase, resolvedApiBase, isCustomApiBase,
    setApiBase, resetApiBase, buildV2exApiUrl }
})
