import { computed, shallowRef, watch, type Ref } from 'vue'
import type { V2exTopic } from '../api/types'
import type { PageScrollState } from '../components/nav/PageScaffold.vue'

export function useDisplaySnapshot(data: Ref<V2exTopic[] | undefined>, identity: Ref<string>) {
  const displayed = shallowRef<V2exTopic[]>()
  const pending = shallowRef<V2exTopic[]>()
  const scroll = shallowRef<PageScrollState>({ top: 0, touching: false, active: true, restoring: true })
  const canApply = computed(() => scroll.value.active && !scroll.value.restoring &&
    !scroll.value.touching && scroll.value.top <= 16)
  const applyPending = () => {
    if (pending.value) displayed.value = pending.value
    pending.value = undefined
  }
  watch(identity, () => { displayed.value = undefined; pending.value = undefined }, { flush: 'sync' })
  watch([data, canApply], ([topics, safe]) => {
    if (!topics) return
    if (!displayed.value || safe) { displayed.value = topics; pending.value = undefined }
    else if (topics !== displayed.value) pending.value = topics
  }, { immediate: true })
  return { displayed, pending, scroll, applyPending }
}
