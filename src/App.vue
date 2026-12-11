<script setup lang="ts">
import { f7, f7App, f7View, f7Navbar, f7Link, f7Button } from 'framework7-vue'
import { ChevronLeft } from 'lucide-vue-next'
import { computed, watchEffect, onBeforeUnmount } from 'vue'
import type { View } from 'framework7/types'
import { useMediaQuery } from '@vueuse/core'
import FloatingTabbar from './components/nav/FloatingTabbar.vue'
import { currentPath, goBack, routes, updateRoute } from './router'
import { readingScales, usePreferences } from './composables/usePreferences'
import { usePwa } from './composables/usePwa'

const { effectiveTheme, readingScale } = usePreferences()
const { needRefresh, remoteVersion, hasNewVersion, checkingUpdate, applyUpdate } = usePwa()
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const standalone = useMediaQuery('(display-mode: standalone)')
const isStandalone = () => standalone.value || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
const detail = computed(() => /^\/(t|go)\//.test(currentPath.value))
const title = computed(() => detail.value ? '返回' : currentPath.value === '/nodes' ? '节点' : currentPath.value === '/library' ? '个人库' : 'V2EX')
const parameters = {
  name: 'V2EX H5', theme: 'ios' as const, routes,
  darkMode: effectiveTheme.value === 'dark',
  clicks: { externalLinks: '.external, a[target="_blank"]' },
  view: {
    browserHistory: true, browserHistorySeparator: '', browserHistoryRoot: window.location.origin,
    browserHistoryInitialMatch: true, browserHistoryStoreHistory: false,
    browserHistoryAnimate: false, browserHistoryAnimateOnLoad: false,
    unloadTabContent: false, iosDynamicNavbar: false,
    iosSwipeBack: isStandalone(), mdSwipeBack: false,
    animate: !reducedMotion.value,
  },
}
let mainView: View.View | undefined
function onViewInit(view: View.View) {
  mainView = view
  view.router.on('routeChange', updateRoute)
  view.router.on('routeChanged', updateRoute)
  updateRoute(view.router.currentRoute)
}
onBeforeUnmount(() => {
  mainView?.router.off('routeChange', updateRoute)
  mainView?.router.off('routeChanged', updateRoute)
})

watchEffect(() => {
  const root = document.documentElement
  root.dataset.theme = effectiveTheme.value
  root.style.colorScheme = effectiveTheme.value
  const scale = readingScales.find(value => value === readingScale.value) ?? 1
  root.style.setProperty('--reading-scale', String(scale))
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content', getComputedStyle(root).getPropertyValue('--color-canvas').trim(),
  )
  if (f7?.initialized) f7.setDarkMode(effectiveTheme.value === 'dark')
})
watchEffect(() => {
  const swipeBack = isStandalone()
  const animate = !reducedMotion.value
  if (!f7?.views?.main) return
  f7.views.main.params.iosSwipeBack = swipeBack
  f7.views.main.params.animate = animate
})
</script>

<template>
  <f7-app v-bind="parameters">
    <f7-view main class="main-view" :url="currentPath" @view:init="onViewInit" />
    <header class="floating-chrome floating-header">
      <f7-navbar class="shell-navbar">
        <f7-link v-if="detail" class="glass header-pill" :href="currentPath.startsWith('/go/') ? '/nodes' : '/'"
          :prevent-router="true" @click="goBack">
          <ChevronLeft class="shell-icon" aria-hidden="true" />{{ title }}
        </f7-link>
        <div v-else class="glass header-pill">{{ title }}</div>
      </f7-navbar>
    </header>
    <div id="page-notices" class="floating-chrome page-notices" />
    <FloatingTabbar v-if="!detail" />
    <aside v-if="hasNewVersion" class="floating-chrome pwa-update" aria-live="polite">
      <f7-button type="button" class="glass control" @click="applyUpdate()">
        <template v-if="needRefresh">有新版本{{ remoteVersion ? ' v' + remoteVersion : '' }} · 点击更新</template>
        <template v-else>发现新版本 v{{ remoteVersion }} · {{ checkingUpdate ? '准备中…' : '点此刷新' }}</template>
      </f7-button>
    </aside>
  </f7-app>
</template>
