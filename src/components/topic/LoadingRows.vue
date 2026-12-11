<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 4 })
</script>
<template>
  <div class="topic-list" role="status" aria-label="加载中" aria-busy="true">
    <div v-for="index in count" :key="index" class="surface-card" aria-hidden="true">
      <div class="skeleton skeleton-line w-full" /><div class="skeleton skeleton-line w-3/4" />
      <div class="skeleton skeleton-line w-1/3" />
    </div>
  </div>
</template>
