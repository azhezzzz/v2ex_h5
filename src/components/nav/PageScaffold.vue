<script setup lang="ts">
import { onActivated, onDeactivated, onMounted, ref } from 'vue'

export interface PageScrollState { top: number; touching: boolean; active: boolean; restoring: boolean }
withDefaults(defineProps<{ noTabbar?: boolean }>(), { noTabbar: false })
const emit = defineEmits<{ state: [value: PageScrollState] }>()
const element = ref<HTMLElement>()
let savedTop = 0
let active = true
let touching = false
let restoring = true
function publish() {
  emit('state', { top: active ? element.value?.scrollTop ?? savedTop : savedTop, touching, active, restoring })
}
function restore() {
  active = true
  restoring = true
  // Mounted/activated hooks run after insertion, before the browser paints.
  if (element.value) element.value.scrollTop = savedTop
  restoring = false
  publish()
}
function onScroll() {
  // KeepAlive detaches the DOM before deactivated; its scrollTop may then be zero.
  if (!active || restoring) return
  savedTop = element.value?.scrollTop ?? savedTop
  publish()
}
function touch(value: boolean) { touching = value; publish() }
function scrollToTop() {
  savedTop = 0
  if (element.value) element.value.scrollTop = 0
  publish()
}
onMounted(restore)
onActivated(restore)
onDeactivated(() => {
  active = false
  touching = false
  publish()
})
defineExpose({ scrollToTop })
</script>

<template>
  <main ref="element" class="page-scroll" :class="{ 'no-tabbar': noTabbar }" @scroll.passive="onScroll"
    @touchstart.passive="touch(true)" @touchend.passive="touch(false)" @touchcancel.passive="touch(false)">
    <div class="page-content"><slot /></div>
  </main>
</template>
