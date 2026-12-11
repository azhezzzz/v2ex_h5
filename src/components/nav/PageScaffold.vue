<script setup lang="ts">
import { nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue'

export interface PageScrollState { top: number; touching: boolean; active: boolean; restoring: boolean }
withDefaults(defineProps<{ noTabbar?: boolean }>(), { noTabbar: false })
const emit = defineEmits<{ state: [value: PageScrollState] }>()
const element = ref<HTMLElement>()
let savedTop = 0
let active = true
let touching = false
let restoring = true
let frame = 0
function publish() {
  emit('state', { top: element.value?.scrollTop ?? savedTop, touching, active, restoring })
}
async function restore() {
  active = true
  restoring = true
  publish()
  await nextTick()
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    if (!active) return
    if (element.value) element.value.scrollTop = savedTop
    restoring = false
    publish()
  })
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
  savedTop = element.value?.scrollTop ?? savedTop
  active = false
  touching = false
  cancelAnimationFrame(frame)
  publish()
})
onBeforeUnmount(() => cancelAnimationFrame(frame))
defineExpose({ scrollToTop })
</script>

<template>
  <main ref="element" class="page-scroll" :class="{ 'no-tabbar': noTabbar }" @scroll.passive="publish"
    @touchstart.passive="touch(true)" @touchend.passive="touch(false)" @touchcancel.passive="touch(false)">
    <div class="page-content"><slot /></div>
  </main>
</template>
