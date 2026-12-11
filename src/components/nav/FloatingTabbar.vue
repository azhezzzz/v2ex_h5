<script setup lang="ts">
import { f7Toolbar, f7Link } from 'framework7-vue'
import { Compass, House, Library } from 'lucide-vue-next'
import { currentPath } from '../../router'

const tabs = [
  { to: '/', label: '首页', icon: House },
  { to: '/nodes', label: '节点', icon: Compass },
  { to: '/library', label: '个人库', icon: Library },
] as const
</script>

<template>
  <nav class="floating-chrome floating-tabbar" aria-label="主导航">
    <f7-toolbar bottom tabbar labels class="glass shell-tabbar">
      <f7-link v-for="tab in tabs" :key="tab.to" :href="tab.to" :animate="false"
        class="shell-tabbar-link" :class="{ 'tab-link-active': currentPath === tab.to }"
        :aria-current="currentPath === tab.to ? 'page' : undefined">
        <component :is="tab.icon" class="shell-icon" aria-hidden="true" />
        <span class="tabbar-label">{{ tab.label }}</span>
      </f7-link>
    </f7-toolbar>
  </nav>
</template>
