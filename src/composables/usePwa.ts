import { createGlobalState, useMediaQuery } from '@vueuse/core'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { computed, ref } from 'vue'

export const usePwa = createGlobalState(() => {
  const registered = ref(false)
  const failed = ref(false)
  const standalone = useMediaQuery('(display-mode: standalone)')
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone
  const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_, registration) { registered.value = Boolean(registration) },
    onRegisterError() { failed.value = true },
  })

  const status = computed(() => {
    if (needRefresh.value) return '有可用更新'
    if (failed.value) return 'Service Worker 注册失败'
    if (offlineReady.value || navigator.serviceWorker?.controller) return '离线外壳已就绪'
    if (registered.value) return 'Service Worker 已注册'
    return import.meta.env.DEV ? '开发模式' : '等待 Service Worker'
  })

  return { status, installed: computed(() => standalone.value || iosStandalone), needRefresh, updateServiceWorker }
})
