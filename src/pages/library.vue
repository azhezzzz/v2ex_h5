<script setup lang="ts">
import { f7Button } from 'framework7-vue'
import { ref, watch } from 'vue'
import { buildV2exApiUrlWithBase, normalizeApiBase, readingScales, usePreferences } from '../composables/usePreferences'
import { usePwa } from '../composables/usePwa'
import PageScaffold from '../components/nav/PageScaffold.vue'


const appVersion = __APP_VERSION__
const { status, needRefresh, checkingUpdate, updateCheckMessage, checkForUpdate, applyUpdate } = usePwa()
const { theme, readingScale, resolvedApiBase, isCustomApiBase, setApiBase, resetApiBase } = usePreferences()
const themes = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟随系统' },
] as const
const draft = ref(resolvedApiBase.value)
const validationError = ref('')
const message = ref('')
const pending = ref(false)
watch(resolvedApiBase, value => { draft.value = value })
watch(draft, () => { validationError.value = ''; message.value = '' }, { flush: 'sync' })

function save() {
  const result = setApiBase(draft.value)
  validationError.value = result.ok ? '' : result.error
  if (result.ok) {
    draft.value = result.value
    message.value = '已保存 API 地址。'
  }
}

function reset() {
  resetApiBase()
  draft.value = resolvedApiBase.value
  validationError.value = ''
  message.value = '已恢复默认 API 地址。'
}

async function testConnection() {
  const result = normalizeApiBase(draft.value)
  validationError.value = result.ok ? '' : result.error
  if (!result.ok) return
  pending.value = true
  const testedBase = result.value
  message.value = `正在测试 ${testedBase}…`
  try {
    const response = await fetch(buildV2exApiUrlWithBase(testedBase, '/topics/hot.json'), {
      signal: AbortSignal.timeout(10_000), credentials: 'omit', cache: 'no-store',
    })
    if (response.status === 403) message.value = 'HTTP 403 · 上游拒绝（可能被防护拦截）'
    else if (response.status === 429) message.value = 'HTTP 429 · 请稍后重试'
    else if (!response.ok) message.value = `HTTP ${response.status} · 请求失败，请稍后重试`
    else {
      const data: unknown = await response.json()
      message.value = Array.isArray(data)
        ? `HTTP ${response.status} · ${data.length} 条主题`
        : `HTTP ${response.status} · 响应格式异常，预期为主题列表`
    }
  } catch (error) {
    message.value = error instanceof Error && error.name === 'TimeoutError'
      ? '请求超时 · 请检查地址或稍后重试'
      : error instanceof SyntaxError ? '响应格式异常 · 未返回有效 JSON'
        : 'CORS 或网络失败 · 请检查代理是否允许浏览器跨域访问'
  } finally {
    message.value = `${testedBase} · ${message.value}`
    pending.value = false
  }
}
</script>

<template>
  <PageScaffold tab-content>
  <section class="grid gap-3 rounded-lg bg-surface p-5">
    <h1 class="text-xl font-semibold">个人库</h1>
    <p class="reading text-ink-secondary">收藏和浏览历史将在后续阶段开放。</p>

    <section class="grid gap-3 border-t border-border pt-3" aria-labelledby="appearance-heading">
      <h2 id="appearance-heading" class="section-title">外观与阅读</h2>
      <fieldset class="grid gap-2">
        <legend class="text-sm font-medium">外观主题</legend>
        <div class="flex flex-wrap gap-2">
          <f7-button v-for="option in themes" :key="option.value" class="control" type="button"
            :aria-pressed="theme === option.value" @click="theme = option.value">{{ option.label }}</f7-button>
        </div>
      </fieldset>
      <fieldset class="grid gap-2">
        <legend class="text-sm font-medium">阅读字号</legend>
        <div class="flex flex-wrap gap-2">
          <f7-button v-for="scale in readingScales" :key="scale" class="control" type="button"
            :aria-pressed="readingScale === scale" @click="readingScale = scale">{{ scale }}</f7-button>
        </div>
      </fieldset>
      <p class="reading">阅读是一场安静的对话。在这里，找到适合自己的字号。</p>
    </section>

    <section class="grid min-w-0 gap-3 border-t border-border pt-3" aria-labelledby="network-heading">
      <h2 id="network-heading" class="text-lg font-semibold">网络与 API 代理</h2>
      <label for="api-base" class="text-sm font-medium">API 地址前缀</label>
      <input id="api-base" v-model="draft" class="field-input" type="text" inputmode="url"
        autocomplete="off" autocapitalize="off" :spellcheck="false" :disabled="pending"
        :aria-invalid="Boolean(validationError)" aria-describedby="api-help api-error api-active"
        placeholder="https://www.v2ex.com">
      <p id="api-error" class="text-sm text-danger" aria-live="polite">{{ validationError }}</p>
      <p id="api-active" class="break-words text-sm text-ink-secondary">
        当前生效（{{ isCustomApiBase ? '自定义' : '默认' }}）：{{ resolvedApiBase }}
      </p>
      <div class="flex flex-wrap gap-2">
        <f7-button type="button" class="control" :disabled="pending" @click="save">保存</f7-button>
        <f7-button type="button" class="control" :disabled="pending" @click="testConnection">
          {{ pending ? '测试中…' : '测试连通性' }}
        </f7-button>
        <f7-button type="button" class="control" :disabled="pending" @click="reset">恢复默认</f7-button>
      </div>
      <p class="break-words text-sm text-ink-secondary" role="status">{{ message }}</p>
      <p id="api-help" class="text-sm text-ink-secondary">
        默认 https://www.v2ex.com，接口自动拼接 /api/...。V2EX 官方接口不支持浏览器 CORS，
        如需在浏览器直接访问，请填写支持 CORS 的代理前缀，例如
        https://your-proxy.example.com/https://www.v2ex.com。
        后续若配合 V2EX v2 Token 使用，Token 将发送至该代理，仅限填写可信自建反代。
      </p>
    </section>

    <div class="grid gap-2 border-t border-border pt-3">
      <div class="flex flex-wrap items-center gap-2">
        <p class="text-sm text-ink-secondary">当前版本 v{{ appVersion }}</p>
        <f7-button class="control" type="button" :disabled="checkingUpdate" @click="checkForUpdate(true)">
          {{ checkingUpdate ? '检查中…' : '检查更新' }}
        </f7-button>
        <f7-button v-if="needRefresh" class="control" type="button" @click="applyUpdate()">立即更新</f7-button>
      </div>
      <p class="text-sm text-ink-secondary" role="status">PWA · {{ status }}</p>
      <p class="text-sm text-ink-secondary" role="status">{{ updateCheckMessage }}</p>
    </div>
  </section>
  </PageScaffold>
</template>
