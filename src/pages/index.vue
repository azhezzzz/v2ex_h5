<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { kSegmented, kSegmentedButton } from 'konsta/vue'
import { useNodesQuery, useTopicListQuery } from '../api/queries'
import PageScaffold from '../components/nav/PageScaffold.vue'
import TopicRow from '../components/topic/TopicRow.vue'
import LoadingRows from '../components/topic/LoadingRows.vue'
import QueryError from '../components/topic/QueryError.vue'
import CacheStatus from '../components/topic/CacheStatus.vue'
import { useDisplaySnapshot } from '../composables/useDisplaySnapshot'
import { usePreferences } from '../composables/usePreferences'

definePage({ meta: { title: 'V2EX', tab: '/', showTabbar: true, stack: 'root' } })
const mode = ref<'hot' | 'latest'>('hot')
const { resolvedApiBase } = usePreferences()
const selectedNode = ref('')
const nodeDirectory = useNodesQuery()
const hotNodes = computed(() => [...(nodeDirectory.data.value ?? [])]
  .sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0) || a.name.localeCompare(b.name, 'en') || a.id - b.id)
  .slice(0, 12))
const query = useTopicListQuery(mode, selectedNode)
const { data, error, isPending, isFetching, isError, dataUpdatedAt } = query
const { displayed, pending, scroll, applyPending } = useDisplaySnapshot(data,
  computed(() => `${resolvedApiBase.value}:${selectedNode.value ? `node:${selectedNode.value}` : mode.value}`))
const scaffold = useTemplateRef('scaffold')
watch([mode, selectedNode], () => scaffold.value?.scrollToTop())
function chooseMode(value: 'hot' | 'latest') { mode.value = value; selectedNode.value = '' }
function toggleNode(name: string) { selectedNode.value = selectedNode.value === name ? '' : name }
function showNewContent() { applyPending(); scaffold.value?.scrollToTop() }
</script>

<template>
  <PageScaffold ref="scaffold" @state="scroll = $event">
    <div class="list-toolbar">
      <k-segmented rounded class="feed-segmented" role="group" aria-label="帖子排序">
        <k-segmented-button v-for="option in (['latest', 'hot'] as const)" :key="option" class="control" type="button"
          :active="!selectedNode && mode === option" :aria-pressed="!selectedNode && mode === option"
          :colors="{ textIos: 'text-ink-secondary', fillTextIos: 'text-ink', fillBgIos: 'bg-surface', clearBgIos: 'bg-transparent' }"
          @click="chooseMode(option)">{{ option === 'hot' ? '热门' : '全部' }}</k-segmented-button>
      </k-segmented>
      <button class="control text-sm" type="button" :disabled="isFetching" @click="query.refetch()">{{ isFetching ? '刷新中…' : '刷新' }}</button>
    </div>
    <div class="node-strip" role="group" aria-label="热门节点">
      <button v-for="node in hotNodes" :key="node.id" class="control text-sm" type="button"
        :aria-pressed="selectedNode === node.name" @click="toggleNode(node.name)">{{ node.title }}</button>
      <RouterLink to="/nodes" class="control shrink-0 whitespace-nowrap text-sm text-ink-secondary">更多节点</RouterLink>
    </div>
    <p v-if="nodeDirectory.isError.value && !nodeDirectory.data.value" class="text-sm text-ink-secondary" role="status">
      节点列表加载失败，<button type="button" class="text-accent underline" @click="nodeDirectory.refetch()">重试</button>
    </p>
    <Teleport v-if="pending && scroll.active" to="#page-notices">
      <button class="glass control text-sm" type="button" @click="showNewContent">有新内容 · 点此刷新</button>
    </Teleport>
    <CacheStatus v-if="displayed" :updated-at="dataUpdatedAt" :failed="isError" />
    <LoadingRows v-if="isPending && !displayed" />
    <QueryError v-else-if="error && !displayed" :error="error" :pending="isFetching" @retry="query.refetch()" />
    <div v-if="displayed" class="topic-list">
      <TopicRow v-for="topic in displayed" :key="topic.id" :topic="topic" />
      <p v-if="!displayed.length" class="surface-card text-sm text-ink-secondary">暂时没有主题。</p>
      <p class="py-4 text-center text-xs text-ink-tertiary">当前接口仅提供近期帖子</p>
    </div>
  </PageScaffold>
</template>
