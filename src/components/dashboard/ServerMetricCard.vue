<script setup lang="ts">
import { Cpu, HardDrive, MemoryStick, Network } from 'lucide-vue-next'
import { NProgress, NTag, NTooltip } from 'naive-ui'
import { computed } from 'vue'

import CountryFlag from '@/components/common/CountryFlag.vue'
import SystemDistroIcon from '@/components/common/SystemDistroIcon.vue'
import type { ServerMetric } from '@/types/dashboard'
import { buildHostnamePresentation } from '@/utils/metric-detail'
import { buildSystemNamePresentation, normalizeSystemName } from '@/utils/system-icon'
import { connectionLabel, formatBytes, formatPercent, formatSpeed, formatUptime, statusLabel } from '@/utils/format'

const props = defineProps<{
  metric: ServerMetric
  privileged?: boolean
}>()

const emit = defineEmits<{
  inspect: [metric: ServerMetric]
}>()

const hostnamePresentation = computed(() => buildHostnamePresentation(props.metric.hostname))
const systemNameLabel = computed(() => normalizeSystemName(props.metric.os))
const systemNamePresentation = computed(() => buildSystemNamePresentation(systemNameLabel.value))

function progressColor(value: number) {
  if (value >= 85) {
    return '#dc2626'
  }

  if (value >= 70) {
    return '#ea580c'
  }

  return '#2563eb'
}

function resolveCountryTitle(metric: ServerMetric) {
  return metric.countryCode ? `IP 所在地区：${metric.countryCode}` : 'IP 所在地区未知'
}
</script>

<template>
  <article class="panel" style="cursor: pointer" @click="emit('inspect', props.metric)">
    <div class="panel-body" style="display: grid; gap: 16px">
      <div class="server-card__header">
        <div class="server-card__title-block">
          <div style="display: flex; align-items: center; gap: 10px">
            <span class="status-dot" :style="{ background: metric.status === 1 ? 'var(--shore-success)' : 'var(--shore-danger)' }" />
            <span class="metric-value" style="font-size: 1rem; font-weight: 600">{{ metric.name }}</span>
          </div>
          <div class="server-card__system">
            <system-distro-icon :os="metric.os" :size="13" />
            <n-tooltip trigger="hover">
              <template #trigger>
                <span class="server-card__system-text server-card__system-text--truncate">
                  {{ systemNamePresentation.label }}
                </span>
              </template>
              <span>{{ systemNamePresentation.tooltip }}</span>
            </n-tooltip>
          </div>
        </div>

        <div class="server-card__status-tags action-strip">
          <n-tag size="small" :type="metric.status === 1 ? 'success' : 'error'">{{ statusLabel(metric.status) }}</n-tag>
          <n-tag size="small" type="info">{{ connectionLabel(metric.connType) }}</n-tag>
        </div>
      </div>

      <div style="display: grid; gap: 12px">
        <div style="display: grid; gap: 6px">
          <div class="server-card__metric-head">
            <div class="server-card__metric-label">
              <Cpu :size="13" />
              <span>CPU</span>
            </div>
            <span class="metric-value">{{ formatPercent(metric.cpuUsage) }}</span>
          </div>
          <n-progress type="line" :show-indicator="false" :percentage="metric.cpuUsage" :color="progressColor(metric.cpuUsage)" />
        </div>

        <div style="display: grid; gap: 6px">
          <div class="server-card__metric-head">
            <div class="server-card__metric-label">
              <MemoryStick :size="13" />
              <span>内存</span>
              <span class="server-card__metric-caption">
                {{ formatBytes(metric.memoryUsed) }} / {{ formatBytes(metric.memoryTotal) }}
              </span>
            </div>
            <span class="metric-value">{{ formatPercent(metric.memoryUsage) }}</span>
          </div>
          <n-progress type="line" :show-indicator="false" :percentage="metric.memoryUsage" :color="progressColor(metric.memoryUsage)" />
        </div>

        <div style="display: grid; gap: 6px">
          <div class="server-card__metric-head">
            <div class="server-card__metric-label">
              <HardDrive :size="13" />
              <span>磁盘</span>
              <span class="server-card__metric-caption">
                {{ formatBytes(metric.diskUsed) }} / {{ formatBytes(metric.diskTotal) }}
              </span>
            </div>
            <span class="metric-value">{{ formatPercent(metric.diskUsage) }}</span>
          </div>
          <n-progress type="line" :show-indicator="false" :percentage="metric.diskUsage" :color="progressColor(metric.diskUsage)" />
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
        <div class="inline-stat">
          <div class="server-card__network-head">
            <div class="server-card__network-title">
              <Network :size="12" />
              入站
            </div>
            <div class="server-card__network-speed metric-value">{{ formatSpeed(metric.networkIn) }}</div>
          </div>
          <div style="color: var(--shore-muted); font-size: 0.85rem">累计 {{ formatBytes(metric.totalNetworkIn) }}</div>
        </div>
        <div class="inline-stat">
          <div class="server-card__network-head">
            <div class="server-card__network-title">
              <Network :size="12" />
              出站
            </div>
            <div class="server-card__network-speed metric-value">{{ formatSpeed(metric.networkOut) }}</div>
          </div>
          <div style="color: var(--shore-muted); font-size: 0.85rem">累计 {{ formatBytes(metric.totalNetworkOut) }}</div>
        </div>
      </div>

      <div class="server-card__meta">
        <div class="server-card__meta-host">
          <CountryFlag :country-code="metric.countryCode" :title="resolveCountryTitle(metric)" />
          <n-tooltip trigger="hover">
            <template #trigger>
              <span class="server-card__meta-hostname server-card__meta-hostname--truncate">
                {{ hostnamePresentation.label }}
              </span>
            </template>
            <span>{{ hostnamePresentation.tooltip }}</span>
          </n-tooltip>
        </div>
        <span class="server-card__meta-uptime">{{ formatUptime(metric.uptimeSec) }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.server-card__header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  min-width: 0;
}

.server-card__title-block {
  display: grid;
  gap: 6px;
  min-width: 0;
  flex: 1 1 auto;
}

.server-card__system {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--shore-muted);
  font-size: 0.82rem;
  line-height: 1.2;
  min-width: 0;
}

.server-card__system-text {
  display: block;
  min-width: 0;
  flex: 1 1 auto;
}

.server-card__system-text--truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.server-card__status-tags {
  gap: 8px;
  justify-content: flex-end;
  flex: 0 0 auto;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.server-card__metric-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.server-card__metric-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--shore-muted);
  min-width: 0;
  flex: 1 1 auto;
}

.server-card__metric-caption {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.78rem;
}

.server-card__network-head {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
}

.server-card__network-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--shore-text);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.server-card__network-speed {
  white-space: nowrap;
}

.server-card__meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: nowrap;
  min-width: 0;
  padding-top: 12px;
  border-top: 1px solid var(--shore-border);
  color: var(--shore-muted);
}

.server-card__meta-host {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}

.server-card__meta-hostname {
  min-width: 0;
  flex: 1 1 auto;
}

.server-card__meta-hostname--truncate {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.server-card__meta-uptime {
  flex: 0 0 auto;
  white-space: nowrap;
}

@media (max-width: 640px) {
  div[style*='grid-template-columns: repeat(2'] {
    grid-template-columns: 1fr !important;
  }
}
</style>
