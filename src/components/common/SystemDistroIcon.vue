<script setup lang="ts">
import { Monitor } from 'lucide-vue-next'
import {
  siAlmalinux,
  siAlpinelinux,
  siAndroid,
  siArchlinux,
  siCentos,
  siDebian,
  siFedora,
  siKalilinux,
  siKubuntu,
  siLinux,
  siLinuxmint,
  siLubuntu,
  siMxlinux,
  siOpensuse,
  siRedhat,
  siRockylinux,
  siUbuntu,
  siVoidlinux,
  siXubuntu,
  siApple,
} from 'simple-icons'
import { computed } from 'vue'

import { normalizeSystemName, resolveSystemIconKey, type SystemIconKey } from '@/utils/system-icon'

interface BrandIconDefinition {
  title: string
  path: string
  hex: string
}

const props = withDefaults(
  defineProps<{
    os?: string | null
    size?: number
  }>(),
  {
    os: '',
    size: 13,
  },
)

const pixelSize = computed(() => Math.max(12, Number(props.size) || 13))
const iconKey = computed(() => resolveSystemIconKey(props.os))
const brandIcon = computed(() => brandIcons[iconKey.value] ?? null)
const iconTitle = computed(() => normalizeSystemName(props.os))

const brandIcons: Partial<Record<SystemIconKey, BrandIconDefinition>> = {
  'alma-linux': siAlmalinux,
  'alpine-linux': siAlpinelinux,
  android: siAndroid,
  'arch-linux': siArchlinux,
  centos: siCentos,
  debian: siDebian,
  fedora: siFedora,
  'kali-linux': siKalilinux,
  kubuntu: siKubuntu,
  linux: siLinux,
  'linux-mint': siLinuxmint,
  lubuntu: siLubuntu,
  macos: siApple,
  'mx-linux': siMxlinux,
  'open-suse': siOpensuse,
  'red-hat': siRedhat,
  'rocky-linux': siRockylinux,
  ubuntu: siUbuntu,
  'void-linux': siVoidlinux,
  xubuntu: siXubuntu,
}
</script>

<template>
  <svg
    v-if="brandIcon"
    class="system-distro-icon system-distro-icon--brand"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    :width="pixelSize"
    :height="pixelSize"
    :aria-label="`${iconTitle} 图标`"
    role="img"
    :style="{ color: `#${brandIcon.hex}` }"
  >
    <title>{{ iconTitle }}</title>
    <path fill="currentColor" :d="brandIcon.path" />
  </svg>

  <Monitor
    v-else
    class="system-distro-icon"
    :size="pixelSize"
    :aria-label="`${iconTitle} 图标`"
    role="img"
  />
</template>

<style scoped>
.system-distro-icon {
  flex: 0 0 auto;
  display: inline-block;
}

.system-distro-icon--brand {
  vertical-align: middle;
}
</style>
