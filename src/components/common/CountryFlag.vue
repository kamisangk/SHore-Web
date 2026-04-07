<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { DEFAULT_COUNTRY_FLAG_ASSET, resolveCountryFlagAsset, resolveCountryLabel } from '@/utils/flag'

const props = withDefaults(
  defineProps<{
    countryCode?: string | null
    size?: number
    title?: string
  }>(),
  {
    size: 16,
    title: undefined,
  },
)

const useFallback = ref(false)

watch(
  () => props.countryCode,
  () => {
    useFallback.value = false
  },
)

const imageSrc = computed(() => {
  if (useFallback.value) {
    return DEFAULT_COUNTRY_FLAG_ASSET
  }

  return resolveCountryFlagAsset(props.countryCode)
})

const titleText = computed(() => props.title ?? `IP 所在地区：${resolveCountryLabel(props.countryCode)}`)
const altText = computed(() => `地区旗帜：${resolveCountryLabel(props.countryCode)}`)

function handleError() {
  useFallback.value = true
}
</script>

<template>
  <span
    class="country-flag"
    :title="titleText"
    :style="{ width: `${size}px`, height: `${Math.round(size * 0.75)}px` }"
  >
    <img :src="imageSrc" :alt="altText" loading="lazy" decoding="async" @error="handleError" />
  </span>
</template>

<style scoped>
.country-flag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex: 0 0 auto;
  line-height: 1;
}

.country-flag img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
</style>
