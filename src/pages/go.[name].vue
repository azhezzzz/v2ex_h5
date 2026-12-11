<script setup lang="ts">
import { useRoute } from 'vue-router'

definePage({ meta: { title: '返回', tab: '/nodes', showTabbar: false, stack: 'detail' } })

const route = useRoute('/go.[name]')
</script>

<template>
  <section class="grid gap-3 rounded-lg bg-surface p-5">
    <h1 class="text-xl font-semibold">节点 {{ route.params.name }}</h1>
    <p class="reading text-ink-secondary">节点主题列表将在后续阶段开放。</p>
  </section>
</template>
