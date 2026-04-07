import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

type AppearanceMode = 'light' | 'dark' | 'system'
type ResolvedMode = 'light' | 'dark'

const STORAGE_KEY = 'shore-appearance-mode'

export const useAppearanceStore = defineStore('appearance', () => {
  const mode = ref<AppearanceMode>('light')
  const systemMode = ref<ResolvedMode>('light')
  const initialized = ref(false)

  const resolvedMode = computed<ResolvedMode>(() => {
    if (mode.value === 'system') {
      return systemMode.value
    }
    return mode.value
  })

  function hydrate() {
    if (initialized.value) {
      applyTheme()
      return
    }

    const saved = localStorage.getItem(STORAGE_KEY) as AppearanceMode | null
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      mode.value = saved
    }

    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      systemMode.value = 'dark'
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => {
      systemMode.value = event.matches ? 'dark' : 'light'
      applyTheme()
    }

    mediaQuery.addEventListener('change', handleChange)
    initialized.value = true
    applyTheme()
  }

  function setMode(value: AppearanceMode) {
    mode.value = value
    localStorage.setItem(STORAGE_KEY, value)
    applyTheme()
  }

  function applyTheme() {
    const root = document.documentElement
    root.dataset.theme = resolvedMode.value
    root.style.colorScheme = resolvedMode.value
  }

  return {
    mode,
    resolvedMode,
    hydrate,
    setMode,
  }
})
