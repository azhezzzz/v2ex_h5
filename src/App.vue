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
const { needRefresh, remoteVersion, hasNewVersion, checkingUpdate, applyUpdate } = usePwa()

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

    <div id="page-notices" class="floating-chrome page-notices" />
    <RouterView v-slot="{ Component, route: pageRoute }">
      <KeepAlive :max="6">
        <component :is="Component" :key="pageRoute.path" />
      </KeepAlive>
    </RouterView>


    <FloatingTabbar v-if="route.meta.showTabbar" />
    <aside v-if="hasNewVersion" class="floating-chrome pwa-update" aria-live="polite">
      <button class="glass control" type="button" @click="applyUpdate()">
        <template v-if="needRefresh">有新版本{{ remoteVersion ? ' v' + remoteVersion : '' }} · 点击更新</template>
        <template v-else>发现新版本 v{{ remoteVersion }} · {{ checkingUpdate ? '准备中…' : '点此刷新' }}</template>
      </button>
    </aside>
  </k-app>
</template>
