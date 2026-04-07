<script setup lang="ts">
import { MonitorCog, MoonStar, SunMedium } from 'lucide-vue-next'
import { computed } from 'vue'

import { useAppearanceStore } from '@/stores/appearance'

const appearanceStore = useAppearanceStore()

const options = [
  { key: 'light', label: '浅色', icon: SunMedium },
  { key: 'dark', label: '暗色', icon: MoonStar },
  { key: 'system', label: '系统', icon: MonitorCog },
] as const

const currentIndex = computed(() => {
  const index = options.findIndex((option) => option.key === appearanceStore.mode)
  return index >= 0 ? index : 0
})

const currentOption = computed(() => options[currentIndex.value])
const nextMode = computed(() => options[(currentIndex.value + 1) % options.length].key)
const nextOption = computed(() => options[(currentIndex.value + 1) % options.length])

function cycleTheme() {
  appearanceStore.setMode(nextMode.value)
}
</script>

<template>
  <div class="theme-toggle" aria-label="主题模式切换">
    <button
      type="button"
      class="theme-toggle__button theme-toggle__button--active"
      :aria-label="`当前${currentOption.label}，点击切换到${nextOption.label}`"
      :title="`当前${currentOption.label}，点击切换到${nextOption.label}`"
      @click="cycleTheme"
    >
      <component :is="currentOption.icon" :size="11" />
      <span class="theme-toggle__label">{{ currentOption.label }}</span>
    </button>
  </div>
</template>
