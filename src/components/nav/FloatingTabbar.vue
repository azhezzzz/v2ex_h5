<script setup lang="ts">
import { kTabbar, kTabbarLink } from 'konsta/vue'
import { Compass, House, Library } from 'lucide-vue-next'
import { useRoute } from 'vue-router'

const route = useRoute()
const tabs = [
  { to: '/', label: '首页', icon: House },
  { to: '/nodes', label: '节点', icon: Compass },
  { to: '/library', label: '个人库', icon: Library },
] as const
</script>

<template>
  <nav class="floating-chrome floating-tabbar" aria-label="主导航">
    <k-tabbar top icons labels class="shell-tabbar" inner-class="glass shell-tabbar-inner">
      <RouterLink v-for="tab in tabs" :key="tab.to" :to="tab.to" custom v-slot="{ href, navigate }">
        <k-tabbar-link
          class="shell-tabbar-link"
          :href="href"
          :label="tab.label"
          :active="route.meta.tab === tab.to"
          :aria-current="route.meta.tab === tab.to ? 'page' : undefined"
          :colors="{ textIos: 'text-ink-secondary', textActiveIos: 'text-ink' }"
          @click="navigate"
        >
          <template #icon>
            <component :is="tab.icon" class="shell-icon" aria-hidden="true" />
          </template>
        </k-tabbar-link>
      </RouterLink>
    </k-tabbar>
  </nav>
</template>
