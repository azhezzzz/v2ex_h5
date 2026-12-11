<script setup lang="ts">
import { useIntervalFn, useNow, useOnline } from '@vueuse/core'
import { computed } from 'vue'
import { relativeTime } from '../../utils/time'
const props = defineProps<{ updatedAt: number; failed: boolean }>()
const online = useOnline()
const now = useNow({ scheduler: callback => useIntervalFn(callback, 60_000) })
const age = computed(() => props.updatedAt ? relativeTime(props.updatedAt / 1000, now.value.getTime()) : '刚刚')
</script>
<template>
  <p v-if="!online || failed" class="px-1 text-xs text-ink-secondary" role="status">
    {{ !online ? `离线 · 缓存于 ${age}` : '刷新失败 · 显示缓存' }}
  </p>
</template>
