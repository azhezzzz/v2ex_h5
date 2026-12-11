<script setup lang="ts">
import type { V2exReply } from '../../api/types'
import { safeImageUrl } from '../../utils/sanitize'
import { relativeTime } from '../../utils/time'
import SanitizedHtml from './SanitizedHtml.vue'
defineProps<{ reply: V2exReply; floor: number; author?: string }>()
</script>

<template>
  <article class="surface-card grid gap-3">
    <div class="flex items-center gap-2">
      <img v-if="safeImageUrl(reply.member.avatar_normal)" :src="safeImageUrl(reply.member.avatar_normal)"
        class="avatar" alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async">
      <div class="metadata min-w-0 flex-1">
        <span class="break-all font-medium text-ink">{{ reply.member.username }}</span>
        <span v-if="reply.member.username === author" class="op-badge">OP</span>
        <time :datetime="new Date(reply.created * 1000).toISOString()">{{ relativeTime(reply.created) }}</time>
      </div>
      <span class="text-xs text-ink-tertiary">#{{ floor }}</span>
    </div>
    <SanitizedHtml :html="reply.content_rendered" :text="reply.content" />
  </article>
</template>
