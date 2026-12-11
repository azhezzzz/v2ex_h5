<script setup lang="ts">
import { kApp } from 'konsta/vue'
import { ChevronLeft } from 'lucide-vue-next'
import { watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FloatingTabbar from './components/nav/FloatingTabbar.vue'
import { readingScales, usePreferences } from './composables/usePreferences'
import { usePwa } from './composables/usePwa'

const route = useRoute()
const router = useRouter()
const { effectiveTheme, readingScale } = usePreferences()
const { needRefresh, updateServiceWorker } = usePwa()

watchEffect(() => {
  const root = document.documentElement
  root.dataset.theme = effectiveTheme.value
  root.style.colorScheme = effectiveTheme.value
  const scale = readingScales.find(value => value === readingScale.value) ?? 1
  root.style.setProperty('--reading-scale', String(scale))
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content', getComputedStyle(root).getPropertyValue('--color-canvas').trim(),
  )
})

function goBack() {
  if (window.history.state?.back) router.back()
  else void router.replace(route.meta.tab)
}
</script>

<template>
  <k-app theme="ios" :dark="effectiveTheme === 'dark'" class="app-shell">
    <header class="floating-chrome floating-header">
      <button v-if="route.meta.stack === 'detail'" class="glass header-pill" type="button" @click="goBack">
        <ChevronLeft class="shell-icon" aria-hidden="true" />
        {{ route.meta.title }}
      </button>
      <div v-else class="glass header-pill">{{ route.meta.title }}</div>
    </header>

    <main :key="route.path" class="page-scroll">
      <RouterView />
    </main>

    <FloatingTabbar v-if="route.meta.showTabbar" />
    <aside v-if="needRefresh" class="floating-chrome pwa-update" aria-live="polite">
      <button class="glass control" type="button" @click="updateServiceWorker()">
        有新版本 · 点击更新
      </button>
    </aside>
  </k-app>
</template>
