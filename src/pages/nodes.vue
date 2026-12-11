<script setup lang="ts">
import { f7Link } from 'framework7-vue'
import PageScaffold from '../components/nav/PageScaffold.vue'
</script>

<template>
  <PageScaffold tab-content>
  <section class="grid gap-3 rounded-lg bg-surface p-5">
    <h1 class="text-xl font-semibold">节点</h1>
    <f7-link class="control justify-self-start" href="/go/python">打开 Python 节点</f7-link>
  </section>
  </PageScaffold>
</template>
