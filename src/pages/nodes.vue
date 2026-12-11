<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { kSegmented, kSegmentedButton } from 'konsta/vue'
import { useNodesQuery } from '../api/queries'
import PageScaffold from '../components/nav/PageScaffold.vue'
import LoadingRows from '../components/topic/LoadingRows.vue'
import QueryError from '../components/topic/QueryError.vue'
import CacheStatus from '../components/topic/CacheStatus.vue'
import { useDisplaySnapshot } from '../composables/useDisplaySnapshot'
import { usePreferences } from '../composables/usePreferences'
import { safeImageUrl } from '../utils/sanitize'

definePage({ meta: { title: '节点', tab: '/nodes', showTabbar: true, stack: 'root' } })
const pageSize = 50
const hotLimit = 30
const mode = ref<'hot' | 'all'>('hot')
const search = ref('')
const limit = ref(pageSize)
const scaffold = useTemplateRef('scaffold')
const { resolvedApiBase } = usePreferences()
const query = useNodesQuery()
const { data, error, isPending, isFetching, isError, dataUpdatedAt } = query
const { displayed, pending, scroll, applyPending } = useDisplaySnapshot(data, resolvedApiBase)
const term = computed(() => search.value.trim().toLocaleLowerCase())
const matchedNodes = computed(() => {
  const result = (displayed.value ?? []).filter(node => !term.value ||
    [node.name, node.title, node.title_alternative ?? ''].some(value => value.toLocaleLowerCase().includes(term.value)))
    .sort((a, b) => (mode.value === 'hot' ? (b.stars ?? 0) - (a.stars ?? 0) : 0) ||
      a.name.localeCompare(b.name, 'en') || a.id - b.id)
  return !term.value && mode.value === 'hot' ? result.slice(0, hotLimit) : result
})
const visibleNodes = computed(() => matchedNodes.value.slice(0, limit.value)
  .map(node => ({ ...node, avatarUrl: safeImageUrl(node.avatar_normal ?? undefined) })))
const summary = computed(() => {
  if (term.value) return displayed.value ? `匹配 ${matchedNodes.value.length} 个节点` : '搜索节点'
  if (mode.value === 'hot') return '热门前 30 个节点（按收藏人数）'
  return displayed.value ? `按节点英文名称排序 · 共 ${matchedNodes.value.length} 个节点` : '按节点英文名称排序'
})
watch([mode, search], () => { limit.value = pageSize; scaffold.value?.scrollToTop() })
function showNewContent() { applyPending(); scaffold.value?.scrollToTop() }
</script>

<template>
  <PageScaffold ref="scaffold" @state="scroll = $event">
    <div class="list-toolbar">
      <k-segmented rounded class="feed-segmented" role="group" aria-label="节点排序">
        <k-segmented-button v-for="option in (['hot', 'all'] as const)" :key="option" class="control" type="button"
          :active="mode === option" :aria-pressed="mode === option"
          :colors="{ textIos: 'text-ink-secondary', fillTextIos: 'text-ink', fillBgIos: 'bg-surface', clearBgIos: 'bg-transparent' }"
          @click="mode = option">{{ option === 'hot' ? '热门' : '全部' }}</k-segmented-button>
      </k-segmented>
      <button class="control text-sm" type="button" :disabled="isFetching" @click="query.refetch()">{{ isFetching ? '刷新中…' : '刷新' }}</button>
    </div>
    <label class="grid gap-2">
      <span class="text-sm font-medium">搜索节点</span>
      <input v-model="search" class="field-input" type="search" placeholder="节点名称或关键词" autocomplete="off">
    </label>
    <p class="px-1 text-xs text-ink-secondary">{{ summary }}</p>
    <Teleport v-if="pending && scroll.active" to="#page-notices">
      <button class="glass control text-sm" type="button" @click="showNewContent">节点列表有更新 · 点此刷新</button>
    </Teleport>
    <CacheStatus v-if="displayed" :updated-at="dataUpdatedAt" :failed="isError" />
    <LoadingRows v-if="isPending && !displayed" />
    <QueryError v-else-if="error && !displayed" :error="error" :pending="isFetching" @retry="query.refetch()" />
    <div v-if="displayed" class="topic-list">
      <RouterLink v-for="node in visibleNodes" :key="node.id" :to="`/go/${encodeURIComponent(node.name)}`" class="surface-card flex items-center gap-3">
        <img v-if="node.avatarUrl" :src="node.avatarUrl" class="avatar" alt=""
          referrerpolicy="no-referrer" loading="lazy" decoding="async">
        <div class="min-w-0 grid gap-1">
          <h2 class="break-all font-medium text-ink">{{ node.title }}</h2>
          <p class="break-all text-xs text-ink-secondary">{{ node.name }}</p>
          <p v-if="node.topics != null || node.stars != null" class="text-xs text-ink-secondary"><template v-if="node.topics != null">{{ node.topics }} 个主题</template><template v-if="node.stars != null">{{ node.topics != null ? ' · ' : '' }}{{ node.stars }} 人收藏</template></p>
        </div>
      </RouterLink>
      <button v-if="visibleNodes.length < matchedNodes.length" class="control justify-self-center text-sm" type="button" @click="limit += pageSize">
        显示更多（剩余 {{ matchedNodes.length - visibleNodes.length }} 个）
      </button>
      <p v-if="!matchedNodes.length" class="surface-card text-sm text-ink-secondary">{{ term ? '没有找到匹配的节点，换个关键词试试。' : '暂时没有节点。' }}</p>
    </div>
  </PageScaffold>
</template>
