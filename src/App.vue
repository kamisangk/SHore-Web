<script setup lang="ts">
import { computed } from 'vue'
import { darkTheme, dateZhCN, NConfigProvider, NDialogProvider, NMessageProvider, NNotificationProvider, zhCN } from 'naive-ui'
import { RouterView } from 'vue-router'
import { useAppearanceStore } from '@/stores/appearance'
import { darkThemeOverrides, lightThemeOverrides } from '@/theme'

const appearanceStore = useAppearanceStore()

const naiveTheme = computed(() => (appearanceStore.resolvedMode === 'dark' ? darkTheme : null))
const themeOverrides = computed(() => (appearanceStore.resolvedMode === 'dark' ? darkThemeOverrides : lightThemeOverrides))
</script>

<template>
  <n-config-provider :theme="naiveTheme" :theme-overrides="themeOverrides" :locale="zhCN" :date-locale="dateZhCN">
    <n-notification-provider>
      <n-dialog-provider>
        <n-message-provider>
          <router-view />
        </n-message-provider>
      </n-dialog-provider>
    </n-notification-provider>
  </n-config-provider>
</template>
