<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { kSegmented, kSegmentedButton } from 'konsta/vue'
import { useTopicListQuery } from '../api/queries'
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
const query = useTopicListQuery(mode)
const { data, error, isPending, isFetching, isError, dataUpdatedAt } = query
const { displayed, pending, scroll, applyPending } = useDisplaySnapshot(data,
  computed(() => `${resolvedApiBase.value}:${mode.value}`))
const scaffold = useTemplateRef('scaffold')
function showNewContent() { applyPending(); scaffold.value?.scrollToTop() }
</script>

<template>
  <PageScaffold ref="scaffold" @state="scroll = $event">
    <div class="list-toolbar">
      <k-segmented rounded class="feed-segmented" role="group" aria-label="帖子排序">
        <k-segmented-button v-for="option in (['hot', 'latest'] as const)" :key="option" class="control" type="button"
          :active="mode === option" :aria-pressed="mode === option"
          :colors="{ textIos: 'text-ink-secondary', fillTextIos: 'text-ink', fillBgIos: 'bg-surface', clearBgIos: 'bg-transparent' }"
          @click="mode = option; scaffold?.scrollToTop()">{{ option === 'hot' ? '热门' : '最新' }}</k-segmented-button>
      </k-segmented>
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
