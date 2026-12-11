<script setup lang="ts">
definePage({ meta: { title: '个人库', tab: '/library', showTabbar: true, stack: 'root' } })

const appVersion = __APP_VERSION__
</script>

<template>
  <section class="grid gap-3 rounded-lg bg-surface p-5">
    <h1 class="text-xl font-semibold">个人库</h1>
    <p class="reading text-ink-secondary">收藏和浏览历史将在后续阶段开放。</p>
    <p class="border-t border-border pt-3 text-sm text-ink-secondary">当前版本 v{{ appVersion }}</p>
  </section>
</template>
