<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { sanitizeHtml } from '../../utils/sanitize'

const props = defineProps<{ html?: string; text?: string }>()
const router = useRouter()
const safe = computed(() => sanitizeHtml(props.html, props.text))
function navigate(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const target = event.target instanceof Element ? event.target.closest('a[data-internal-route]') : null
  const path = target?.getAttribute('data-internal-route')
  if (path) { event.preventDefault(); void router.push(path) }
}
</script>

<template>
  <div class="prose" @click="navigate" v-html="safe" />
</template>
