<script setup lang="ts">
import { useResizeObserver, useWindowSize } from '@vueuse/core'
import { computed, onMounted, reactive, ref } from 'vue'
import { readingScales, usePreferences } from '../composables/usePreferences'
import { usePwa } from '../composables/usePwa'

definePage({ meta: { title: 'V2EX', tab: '/', showTabbar: true, stack: 'root' } })

const appVersion = __APP_VERSION__

const { theme, readingScale, resolvedApiBase, buildV2exApiUrl } = usePreferences()
const { installed, status } = usePwa()
const { width, height } = useWindowSize()
const rem = ref('')
const updateRem = () => { rem.value = getComputedStyle(document.documentElement).fontSize }
onMounted(updateRem)
useResizeObserver(document.documentElement, updateRem)

const themes = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟随系统' },
] as const
const hotTopicsUrl = computed(() => buildV2exApiUrl('/topics/hot.json'))
const result = reactive({ pending: false, message: '', failed: false })

async function check() {
  result.pending = true
  result.message = '请求中…'
  result.failed = false
  try {
    const response = await fetch(hotTopicsUrl.value, {
      signal: AbortSignal.timeout(10_000), credentials: 'omit', cache: 'no-store',
    })
    if (!response.ok) {
      result.failed = true
      const retryLater = response.status === 429 || response.status >= 500
      result.message = `HTTP ${response.status}${retryLater ? ' · 请稍后重试' : ''}`
      return
    }
    const data: unknown = await response.json()
    result.failed = !Array.isArray(data)
    result.message = Array.isArray(data) ? `HTTP ${response.status} · ${data.length} 条主题` :
      `HTTP ${response.status} · 响应格式异常，预期为主题列表`
  } catch (error) {
    result.failed = true
    result.message = error instanceof Error && error.name === 'TimeoutError'
      ? '请求超时' : '请求失败 · 可能是 CORS 或网络问题'
  } finally {
    result.pending = false
  }
}
</script>

<template>
  <section class="grid gap-4 rounded-lg bg-surface p-5">
    <h1 class="text-xl font-semibold">Phase 0b 验证</h1>

    <fieldset class="space-y-2">
      <legend class="text-sm font-medium">主题</legend>
      <div class="flex flex-wrap gap-2">
        <button v-for="option in themes" :key="option.value" type="button" class="control"
          :aria-pressed="theme === option.value" @click="theme = option.value">{{ option.label }}</button>
      </div>
    </fieldset>

    <fieldset class="space-y-2">
      <legend class="text-sm font-medium">阅读字号</legend>
      <div class="flex flex-wrap gap-2">
        <button v-for="scale in readingScales" :key="scale" type="button" class="control"
          :aria-pressed="readingScale === scale" @click="readingScale = scale">{{ scale }}</button>
      </div>
    </fieldset>
    <p class="reading">阅读字号预览。顶部和底部导航保持原有尺寸。</p>

    <dl class="grid gap-2 border-t border-border pt-4 text-sm">
      <div class="flex justify-between gap-2"><dt>版本</dt><dd>v{{ appVersion }}</dd></div>
      <div class="flex justify-between gap-2"><dt>视口</dt><dd>{{ width }} × {{ height }} px</dd></div>
      <div class="flex justify-between gap-2"><dt>1rem</dt><dd>{{ rem }}</dd></div>
      <div class="flex justify-between gap-2"><dt class="shrink-0">API Base</dt><dd class="min-w-0 break-all text-right">{{ resolvedApiBase }}</dd></div>
      <div class="flex justify-between gap-2"><dt>PWA</dt><dd>{{ installed ? '独立窗口' : '浏览器' }} · {{ status }}</dd></div>
    </dl>

    <div class="grid gap-2 border-t border-border pt-4">
      <div>
        <button type="button" class="control max-w-full break-all text-sm" :disabled="result.pending" @click="check">
          测试 {{ hotTopicsUrl }}
        </button>
        <p class="mt-1 break-words text-sm text-ink-secondary" aria-live="polite">{{ result.message }}</p>
      </div>
      <div v-if="result.failed" class="grid gap-2">
        <p class="text-sm text-ink-secondary">请前往个人库，设置支持浏览器 CORS 的 API 代理前缀。</p>
        <RouterLink class="control justify-self-start" to="/library">前往个人库设置代理</RouterLink>
      </div>
    </div>

    <RouterLink class="control justify-self-start" to="/t/1">打开示例主题</RouterLink>
  </section>
</template>
