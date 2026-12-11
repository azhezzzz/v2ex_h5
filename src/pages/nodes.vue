<script setup lang="ts">
import PageScaffold from '../components/nav/PageScaffold.vue'
definePage({ meta: { title: '节点', tab: '/nodes', showTabbar: true, stack: 'root' } })
</script>

<template>
  <PageScaffold>
  <section class="grid gap-3 rounded-lg bg-surface p-5">
    <h1 class="text-xl font-semibold">节点</h1>
    <RouterLink class="control justify-self-start" to="/go/python">打开 Python 节点</RouterLink>
  </section>
  </PageScaffold>
</template>
