import { createGlobalState, useDocumentVisibility, useMediaQuery, useOnline } from '@vueuse/core'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { computed, ref, watch } from 'vue'

export const usePwa = createGlobalState(() => {
  const registered = ref(false)
  const failed = ref(false)
  const remoteVersion = ref<string | null>(null)
  const checkingUpdate = ref(false)
  const updateCheckMessage = ref('')
  const visibility = useDocumentVisibility()
  const online = useOnline()
  const standalone = useMediaQuery('(display-mode: standalone)')
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone
  let registration: ServiceWorkerRegistration | undefined
  let lastAutomaticCheck = -Infinity
  const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_, value) {
      registration = value
      registered.value = Boolean(value)
    },
    onRegisterError() { failed.value = true },
  })
  const hasNewVersion = computed(() => needRefresh.value ||
    (remoteVersion.value !== null && remoteVersion.value !== __APP_VERSION__))

  function newVersionMessage(version: string) {
    return needRefresh.value
      ? `发现新版本 v${version}，点击更新`
      : `发现新版本 v${version}，正在准备更新…`
  }

  async function checkForUpdate(manual = false) {
    if (checkingUpdate.value) return
    const now = Date.now()
    if (!manual && now - lastAutomaticCheck < 30_000) return
    if (!manual) lastAutomaticCheck = now
    checkingUpdate.value = true
    if (manual) updateCheckMessage.value = '正在检查更新…'
    void registration?.update().catch(() => undefined)
    try {
      const response = await fetch(`/app-config.json?t=${now}`, {
        cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(8_000),
      })
      if (!response.ok) throw new Error('Update check failed')
      const config: unknown = await response.json()
      if (!config || typeof config !== 'object' || !('version' in config) ||
        typeof config.version !== 'string' || !config.version.trim()) {
        throw new Error('Invalid app version')
      }
      const version = config.version.trim()
      if (version !== __APP_VERSION__) {
        remoteVersion.value = version
        updateCheckMessage.value = newVersionMessage(version)
      } else {
        remoteVersion.value = null
        updateCheckMessage.value = manual ? `已是最新版本 v${__APP_VERSION__}` : ''
      }
    } catch {
      if (manual) updateCheckMessage.value = '检查更新失败（网络异常或超时）'
    } finally {
      checkingUpdate.value = false
    }
  }

  async function applyUpdate() {
    if (needRefresh.value) await updateServiceWorker(true)
    else if (!navigator.serviceWorker?.controller && hasNewVersion.value) window.location.reload()
    else await checkForUpdate(true)
  }

  watch(needRefresh, ready => {
    if (ready && remoteVersion.value) updateCheckMessage.value = newVersionMessage(remoteVersion.value)
  })
  watch(visibility, (value, previous) => {
    if (value === 'visible' && previous !== 'visible') void checkForUpdate(false)
  })
  watch(online, (value, previous) => {
    if (value && !previous) void checkForUpdate(false)
  })
  void checkForUpdate(false)

  const status = computed(() => {
    if (needRefresh.value) return '有可用更新'
    if (failed.value) return 'Service Worker 注册失败'
    if (offlineReady.value || navigator.serviceWorker?.controller) return '离线外壳已就绪'
    if (registered.value) return 'Service Worker 已注册'
    return import.meta.env.DEV ? '开发模式' : '等待 Service Worker'
  })

  return {
    status, installed: computed(() => standalone.value || iosStandalone),
    needRefresh, remoteVersion, checkingUpdate, updateCheckMessage, hasNewVersion,
    checkForUpdate, applyUpdate, updateServiceWorker,
  }
})
