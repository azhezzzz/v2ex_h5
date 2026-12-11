<script setup lang="ts">
import { f7Page, f7Tabs, f7Tab } from 'framework7-vue'
</script>

<template>
  <f7-page name="root" :page-content="false" no-navbar no-toolbar>
    <f7-tabs routable class="root-tabs">
      <f7-tab id="home-tab" class="root-tab" />
      <f7-tab id="nodes-tab" class="root-tab" />
      <f7-tab id="library-tab" class="root-tab" />
    </f7-tabs>
  </f7-page>
</template>
