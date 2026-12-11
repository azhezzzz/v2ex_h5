<script setup lang="ts">
import { f7Button, f7Link } from 'framework7-vue'
import { computed } from 'vue'
import { V2exApiError } from '../../api/v2ex'
const props = defineProps<{ error: unknown; pending?: boolean }>()
defineEmits<{ retry: [] }>()
const message = computed(() => props.error instanceof V2exApiError ? props.error.message : '暂时无法加载，请稍后重试')
const network = computed(() => props.error instanceof V2exApiError && props.error.kind === 'cors_or_network')
</script>
<template>
  <div class="surface-card grid gap-3" role="status">
    <p class="text-sm text-ink-secondary">{{ message }}</p>
    <div class="flex flex-wrap gap-2">
      <f7-button class="control" type="button" :disabled="pending" @click="$emit('retry')">{{ pending ? '重试中…' : '重试' }}</f7-button>
      <f7-link v-if="network" href="/library" class="control">前往个人库配置代理</f7-link>
    </div>
  </div>
</template>
