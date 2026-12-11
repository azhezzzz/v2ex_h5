<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { useNodeQuery, useNodeTopicsQuery } from '../api/queries'
import PageScaffold from '../components/nav/PageScaffold.vue'
import TopicRow from '../components/topic/TopicRow.vue'
import SanitizedHtml from '../components/topic/SanitizedHtml.vue'
import LoadingRows from '../components/topic/LoadingRows.vue'
import QueryError from '../components/topic/QueryError.vue'
import CacheStatus from '../components/topic/CacheStatus.vue'
import { useDisplaySnapshot } from '../composables/useDisplaySnapshot'
import { usePreferences } from '../composables/usePreferences'

definePage({ meta: { title: '返回', tab: '/nodes', showTabbar: false, stack: 'detail' } })
const name = useRoute('/go.[name]').params.name
const nodeQuery = useNodeQuery(name)
const listQuery = useNodeTopicsQuery(name)
const { data: node, error: nodeError } = nodeQuery
const { data, error, isPending, isFetching, isError, dataUpdatedAt } = listQuery
const { resolvedApiBase } = usePreferences()
const { displayed, pending, scroll, applyPending } = useDisplaySnapshot(data,
  computed(() => `${resolvedApiBase.value}:${name}`))
const scaffold = useTemplateRef('scaffold')
function refresh() { void nodeQuery.refetch(); void listQuery.refetch() }
function showNewContent() { applyPending(); scaffold.value?.scrollToTop() }
</script>

<template>
  <PageScaffold ref="scaffold" no-tabbar @state="scroll = $event">
    <section v-if="node" class="surface-card grid gap-3">
      <div class="list-toolbar">
        <h1 class="text-xl font-semibold">{{ node.title }}</h1>
        <button class="control text-sm" type="button" :disabled="isFetching || nodeQuery.isFetching.value" @click="refresh">{{ isFetching ? '刷新中…' : '刷新' }}</button>
      </div>
      <SanitizedHtml v-if="node.header" :html="node.header" />
      <p class="text-xs text-ink-secondary">{{ node.name }}<template v-if="node.topics !== undefined"> · {{ node.topics }} 个主题</template></p>
      <CacheStatus :updated-at="nodeQuery.dataUpdatedAt.value" :failed="nodeQuery.isError.value" />
    </section>
    <LoadingRows v-else-if="nodeQuery.isPending.value" :count="1" />
    <QueryError v-if="nodeError" :error="nodeError" :pending="nodeQuery.isFetching.value" @retry="nodeQuery.refetch()" />
    <Teleport v-if="pending && scroll.active" to="#page-notices">
      <button class="glass control text-sm" type="button" @click="showNewContent">有新内容 · 点此刷新</button>
    </Teleport>
    <CacheStatus v-if="displayed" :updated-at="dataUpdatedAt" :failed="isError" />
    <LoadingRows v-if="isPending && !displayed" />
    <QueryError v-if="error && !displayed" :error="error" :pending="isFetching" @retry="listQuery.refetch()" />
    <div v-if="displayed" class="topic-list">
      <TopicRow v-for="topic in displayed" :key="topic.id" :topic="topic" />
      <p v-if="!displayed.length" class="surface-card text-sm text-ink-secondary">这个节点暂时没有近期主题。</p>
      <p class="py-4 text-center text-xs text-ink-tertiary">当前接口仅提供近期帖子</p>
    </div>
  </PageScaffold>
</template>
