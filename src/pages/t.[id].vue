<script setup lang="ts">
import { useRoute } from 'vue-router'

definePage({ meta: { title: '返回', tab: '/', showTabbar: false, stack: 'detail' } })

const route = useRoute('/t.[id]')
</script>

<template>
  <section class="grid gap-3 rounded-lg bg-surface p-5">
    <h1 class="text-xl font-semibold">主题 #{{ route.params.id }}</h1>
    <p class="reading text-ink-secondary">主题详情将在后续阶段开放。</p>
  </section>
</template>
