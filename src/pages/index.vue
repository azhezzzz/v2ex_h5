<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useTopicListQuery } from '../api/queries'
import { homeCategories, type HomeFeed } from '../config/homeNodes'
import PageScaffold from '../components/nav/PageScaffold.vue'
import TopicRow from '../components/topic/TopicRow.vue'
import LoadingRows from '../components/topic/LoadingRows.vue'
import QueryError from '../components/topic/QueryError.vue'
import CacheStatus from '../components/topic/CacheStatus.vue'
import { useDisplaySnapshot } from '../composables/useDisplaySnapshot'
import { usePreferences } from '../composables/usePreferences'

definePage({ meta: { title: 'V2EX', tab: '/', showTabbar: true, stack: 'root' } })
const mode = ref<HomeFeed>('latest')
const { resolvedApiBase } = usePreferences()
const selectedNode = ref('')
const homeEntries: { name: HomeFeed; title: string }[] = [
  { name: 'latest', title: '全部' }, { name: 'hot', title: '最热' },
  ...homeCategories,
]
const selectedCategory = computed(() => homeCategories.find(category => category.name === mode.value))
const sourceTitle = computed(() => selectedNode.value
  ? homeCategories.flatMap(category => [...category.nodes]).find(node => node.name === selectedNode.value)?.title
  : homeEntries.find(entry => entry.name === mode.value)?.title)
const query = useTopicListQuery(mode, selectedNode)
const { data, error, isPending, isFetching, isError, dataUpdatedAt } = query
const { displayed, pending, scroll, applyPending } = useDisplaySnapshot(data,
  computed(() => `${resolvedApiBase.value}:${selectedNode.value ? `node:${selectedNode.value}` : mode.value}`))
const scaffold = useTemplateRef('scaffold')
watch([mode, selectedNode], () => scaffold.value?.scrollToTop())
function chooseEntry(value: HomeFeed) {
  mode.value = value
  selectedNode.value = ''
}
function showNewContent() { applyPending(); scaffold.value?.scrollToTop() }
</script>

<template>
  <PageScaffold ref="scaffold" @state="scroll = $event">
    <div class="node-strip" role="group" aria-label="首页分类">
      <button v-for="entry in homeEntries"
        :key="entry.name" class="control text-sm" type="button" :aria-pressed="mode === entry.name"
        @click="chooseEntry(entry.name)">{{ entry.title }}</button>
      <a href="https://www.v2ex.com/xna" target="_blank" rel="noopener noreferrer" class="control text-sm" aria-label="VXNA（在新标签页打开）">VXNA ↗</a>
    </div>
    <template v-if="selectedCategory">
      <div class="node-strip" role="group" :aria-label="`${selectedCategory.title}节点`">
        <button class="control text-sm" type="button" :aria-pressed="!selectedNode" @click="selectedNode = ''">全部</button>
        <button v-for="node in selectedCategory.nodes" :key="node.name" class="control text-sm" type="button"
          :aria-pressed="selectedNode === node.name" @click="selectedNode = node.name">{{ node.title }}</button>
      </div>
    </template>
    <p v-if="selectedCategory && !selectedNode" class="text-xs text-ink-secondary">合并本分类下固定节点的近期主题</p>
    <div class="list-toolbar">
      <h2 class="section-title" aria-live="polite">{{ sourceTitle }} · 近期主题</h2>
      <button class="control text-sm" type="button" :disabled="isFetching" @click="query.refetch()">{{ isFetching ? '刷新中…' : '刷新' }}</button>
    </div>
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
