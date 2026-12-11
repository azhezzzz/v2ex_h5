<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { f7Page, f7PageContent } from 'framework7-vue'

export interface PageScrollState { top: number; touching: boolean; active: boolean; restoring: boolean }
withDefaults(defineProps<{ noTabbar?: boolean; tabContent?: boolean }>(), { noTabbar: false, tabContent: false })
const emit = defineEmits<{ state: [value: PageScrollState] }>()
const content = ref<{ $el: HTMLElement }>()
// Framework7 owns page retention and scroll restoration; this state only gates list updates.
let active = false
let touching = false
let restoring = true
function publish() {
  emit('state', { top: content.value?.$el.scrollTop ?? 0, touching, active, restoring })
}
function touch(value: boolean) { touching = value; publish() }
function scrollToTop() {
  if (content.value) content.value.$el.scrollTop = 0
  publish()
}
onMounted(() => {
  const element = content.value!.$el
  const page = element.closest('.page')!
  const tab = element.closest('.root-tab')
  const view = page.closest('.view')!
  const visible = () => !tab || tab.classList.contains('tab-active')
  const beforeIn = () => { active = visible(); restoring = true; publish() }
  const afterIn = () => { active = visible(); restoring = false; publish() }
  const beforeOut = () => { active = false; touching = false; restoring = true; publish() }
  const tabShow = () => { active = page.classList.contains('page-current'); restoring = false; publish() }
  const tabHide = () => { active = false; touching = false; publish() }
  const swipeMove = () => { restoring = true; publish() }
  const swipeEnd = () => {
    active = page.classList.contains('page-current') && visible()
    restoring = false
    touching = false
    publish()
  }
  useEventListener(view, 'swipeback:move', swipeMove)
  useEventListener(view, ['swipeback:afterreset', 'swipeback:afterchange'], swipeEnd)
  useEventListener(page, 'page:beforein', beforeIn)
  useEventListener(page, 'page:afterin', afterIn)
  useEventListener(page, 'page:beforeout', beforeOut)
  useEventListener(tab, 'tab:show', tabShow)
  useEventListener(tab, 'tab:hide', tabHide)
  active = page.classList.contains('page-current') && visible()
  restoring = false
  publish()
})
defineExpose({ scrollToTop })
</script>

<template>
  <component :is="tabContent ? 'div' : f7Page" v-bind="tabContent ? {} : { pageContent: false, noNavbar: true, noToolbar: true }"
    class="page-scaffold">
    <f7-page-content ref="content" class="page-scroll" :class="{ 'no-tabbar': noTabbar }" @scroll.passive="publish"
      @touchstart.passive="touch(true)" @touchend.passive="touch(false)" @touchcancel.passive="touch(false)">
      <div class="page-body"><slot /></div>
    </f7-page-content>
  </component>
</template>
