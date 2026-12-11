import { createGlobalState, usePreferredColorScheme, useStorage } from '@vueuse/core'
import { computed } from 'vue'

export const readingScales = [0.92, 1, 1.08, 1.16] as const

export const usePreferences = createGlobalState(() => {
  const theme = useStorage<'system' | 'light' | 'dark'>('theme', 'system')
  const readingScale = useStorage('readingScale', 1)
  const systemTheme = usePreferredColorScheme()
  const effectiveTheme = computed(() => {
    if (theme.value === 'light' || theme.value === 'dark') return theme.value
    return systemTheme.value === 'dark' ? 'dark' : 'light'
  })

  return { theme, readingScale, effectiveTheme }
})
