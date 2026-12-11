<script setup lang="ts">
import { f7Link } from 'framework7-vue'
import type { V2exTopic } from '../../api/types'
import { safeImageUrl } from '../../utils/sanitize'
import { relativeTime } from '../../utils/time'
defineProps<{ topic: V2exTopic }>()
</script>

<template>
  <article class="surface-card grid gap-2">
    <h2 class="topic-title"><f7-link :href="`/t/${topic.id}`">{{ topic.title }}</f7-link></h2>
    <div class="flex items-center gap-2">
      <img v-if="safeImageUrl(topic.member.avatar_normal)" :src="safeImageUrl(topic.member.avatar_normal)"
        class="avatar" alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async">
      <div class="metadata min-w-0 flex-1">
        <span class="break-all font-medium">{{ topic.member.username }}</span>
        <time :datetime="new Date(topic.created * 1000).toISOString()">{{ relativeTime(topic.last_touched ?? topic.created) }}</time>
        <span>{{ topic.replies }} 回复</span>
      </div>
      <f7-link :href="`/go/${encodeURIComponent(topic.node.name)}`" class="node-link shrink-0">{{ topic.node.title }}</f7-link>
    </div>
  </article>
</template>
