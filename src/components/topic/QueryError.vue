<script setup lang="ts">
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
      <button class="control" type="button" :disabled="pending" @click="$emit('retry')">{{ pending ? '重试中…' : '重试' }}</button>
      <RouterLink v-if="network" to="/library" class="control">前往个人库配置代理</RouterLink>
    </div>
  </div>
</template>
