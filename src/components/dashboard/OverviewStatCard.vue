<script setup lang="ts">
defineProps<{
  title: string
  value: string
  description?: string
}>()
</script>

<template>
  <article class="metric-card">
    <div class="metric-card__label">{{ title }}</div>
    <div class="metric-card__value metric-value">{{ value }}</div>
    <div v-if="description" class="metric-card__note">{{ description }}</div>
  </article>
</template>
