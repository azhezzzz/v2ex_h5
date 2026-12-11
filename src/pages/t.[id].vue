<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useTopicDetailQuery, useTopicRepliesQuery } from '../api/queries'
import PageScaffold from '../components/nav/PageScaffold.vue'
import SanitizedHtml from '../components/topic/SanitizedHtml.vue'
import ReplyItem from '../components/topic/ReplyItem.vue'
import LoadingRows from '../components/topic/LoadingRows.vue'
import QueryError from '../components/topic/QueryError.vue'
import CacheStatus from '../components/topic/CacheStatus.vue'
import { safeImageUrl } from '../utils/sanitize'
import { relativeTime } from '../utils/time'

definePage({ meta: { title: '返回', tab: '/', showTabbar: false, stack: 'detail' } })
// Each cached route instance owns its original parameter; useRoute itself is global and reactive.
const id = useRoute('/t.[id]').params.id
const topicQuery = useTopicDetailQuery(id)
const replyQuery = useTopicRepliesQuery(id)
const { data: topic, isFetching, isPending, isPlaceholderData, error } = topicQuery
const { data: replies, isPending: repliesPending, isFetching: repliesFetching, error: repliesError } = replyQuery
function refresh() { void topicQuery.refetch(); void replyQuery.refetch() }
</script>

<template>
  <PageScaffold no-tabbar>
    <LoadingRows v-if="isPending" :count="1" />
    <QueryError v-if="error" :error="error" :pending="isFetching" @retry="topicQuery.refetch()" />
    <article v-if="topic" class="surface-card grid gap-4">
      <div class="flex items-center justify-between gap-2">
        <RouterLink :to="`/go/${encodeURIComponent(topic.node.name)}`" class="node-link">{{ topic.node.title }}</RouterLink>
        <button class="control text-sm" type="button" :disabled="isFetching || repliesFetching" @click="refresh">{{ isFetching || repliesFetching ? '刷新中…' : '刷新' }}</button>
      </div>
      <h1 class="text-xl font-semibold leading-tight break-words">{{ topic.title }}</h1>
      <div class="flex items-center gap-2">
        <img v-if="safeImageUrl(topic.member.avatar_normal)" :src="safeImageUrl(topic.member.avatar_normal)"
          class="avatar" alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async">
        <div class="metadata">
          <span class="font-medium text-ink">{{ topic.member.username }}</span>
          <time :datetime="new Date(topic.created * 1000).toISOString()">{{ relativeTime(topic.created) }}</time>
          <span>{{ topic.replies }} 回复</span>
        </div>
      </div>
      <p v-if="isPlaceholderData" class="text-xs text-ink-tertiary" role="status">正在加载完整主题…</p>
      <SanitizedHtml v-if="topic.content_rendered || topic.content" :html="topic.content_rendered" :text="topic.content" />
      <CacheStatus v-if="!isPlaceholderData" :updated-at="topicQuery.dataUpdatedAt.value" :failed="topicQuery.isError.value" />
    </article>
    <section class="grid gap-2" aria-labelledby="replies-title">
      <h2 id="replies-title" class="section-title px-1">回复<span v-if="replies" class="ml-2 text-sm text-ink-secondary">{{ replies.length }}</span></h2>
      <LoadingRows v-if="repliesPending" :count="3" />
      <QueryError v-if="repliesError" :error="repliesError" :pending="repliesFetching" @retry="replyQuery.refetch()" />
      <CacheStatus v-if="replies" :updated-at="replyQuery.dataUpdatedAt.value" :failed="replyQuery.isError.value" />
      <ReplyItem v-for="(reply, index) in replies" :key="reply.id" :reply="reply" :floor="index + 1" :author="topic?.member.username" />
      <p v-if="replies && !replies.length" class="surface-card text-sm text-ink-secondary">还没有回复，先读读正文吧。</p>
    </section>
  </PageScaffold>
</template>
