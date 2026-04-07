<script setup lang="ts">
import { NDatePicker, NDrawer, NDrawerContent, NEmpty, NSpin, NTag, NTooltip } from 'naive-ui'
import { computed, ref, watch } from 'vue'

import CountryFlag from '@/components/common/CountryFlag.vue'
import MetricTrendCard from '@/components/dashboard/MetricTrendCard.vue'
import { useDashboardStore } from '@/stores/dashboard'
import type { ServerMetric } from '@/types/dashboard'
import {
  buildHistoryQueryRange,
  HISTORY_RANGE_PRESETS,
  resolveHistoryAnchor,
  resolveHistoryRangeLabel,
  type HistoryRangePreset,
} from '@/utils/history-range'
import { buildMetricTrendCards, buildTrendLabels, buildTrendTimeline } from '@/utils/history-trend'
import {
  buildCPUModelPresentation,
  formatArchitectureValue,
  formatCollectedAtLabel,
  formatCPUCoreSummary,
  formatLocationValue,
  formatMemoryWithSwapValue,
} from '@/utils/metric-detail'
import { connectionLabel, formatBytes, formatUptime, statusLabel } from '@/utils/format'

const props = defineProps<{
  show: boolean
  metric: ServerMetric | null
  privileged?: boolean
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
}>()

const dashboardStore = useDashboardStore()

const selectedPreset = ref<HistoryRangePreset>('realtime')
const customRange = ref<[number, number] | null>(null)

const metric = computed(() => {
  const metricId = props.metric?.id
  if (!metricId) {
    return props.metric
  }

  return dashboardStore.metrics.find((item) => item.id === metricId) ?? props.metric
})

const hostNameLabel = computed(() => metric.value?.hostname?.trim() || '未采集')
const osLabel = computed(() => metric.value?.os?.trim() || '未采集')
const architectureLabel = computed(() => formatArchitectureValue(metric.value?.architecture, metric.value?.virtualization))
const cpuModelPresentation = computed(() => buildCPUModelPresentation(metric.value?.cpuModel, metric.value?.cpuSockets))
const cpuCoreSummaryLabel = computed(() =>
  formatCPUCoreSummary(
    metric.value?.cpuCores,
    metric.value?.cpuThreads,
    metric.value?.cpuPerformanceCores,
    metric.value?.cpuEfficiencyCores,
  ),
)
const memoryLabel = computed(() =>
  metric.value
    ? formatMemoryWithSwapValue(
        metric.value.memoryUsed,
        metric.value.memoryTotal,
        metric.value.swapUsed,
        metric.value.swapTotal,
      )
    : '未采集 | No Swap',
)
const gpuLabel = computed(() => metric.value?.gpuModel?.trim() || '未检测到')
const totalNetworkInLabel = computed(() => formatBytes(metric.value?.totalNetworkIn ?? 0))
const totalNetworkOutLabel = computed(() => formatBytes(metric.value?.totalNetworkOut ?? 0))
const uptimeLabel = computed(() => formatUptime(metric.value?.uptimeSec ?? 0))
const locationLabel = computed(() => formatLocationValue(metric.value?.countryCode))
const reportTimeLabel = computed(() => formatCollectedAtLabel(metric.value?.collectedAt))
const customRangeRequired = computed(() => selectedPreset.value === 'custom' && !customRange.value)
const visibleHistory = computed(() => (customRangeRequired.value ? [] : dashboardStore.history))
const historyQuery = computed(() =>
  buildHistoryQueryRange(
    {
      preset: selectedPreset.value,
      customRange: customRange.value,
    },
    selectedPreset.value === 'realtime' ? new Date() : resolveHistoryAnchor(metric.value?.collectedAt),
  ),
)
const trendTimeline = computed(() => buildTrendTimeline(visibleHistory.value, selectedPreset.value, historyQuery.value))
const trendLabels = computed(() => buildTrendLabels(trendTimeline.value, selectedPreset.value))
const trendCards = computed(() => buildMetricTrendCards(metric.value, trendTimeline.value))
const emptyDescription = computed(() =>
  customRangeRequired.value ? '请选择自定义时间范围' : '当前时间范围内暂无可绘制的历史数据。',
)

watch(
  () =>
    [
      props.show,
      metric.value?.id,
      metric.value?.status,
      metric.value?.collectedAt,
      props.privileged,
      selectedPreset.value,
      customRange.value?.[0],
      customRange.value?.[1],
      selectedPreset.value === 'realtime' ? dashboardStore.realtimeRevision : 0,
    ] as const,
  () => {
    if (!props.show || !metric.value?.id) {
      return
    }

    void syncHistory()
  },
  { immediate: true },
)

async function syncHistory() {
  const serverId = metric.value?.id
  const query = historyQuery.value

  if (!serverId || !query) {
    return
  }

  await dashboardStore.fetchHistory(serverId, {
    privileged: props.privileged,
    from: query.from,
    to: query.to,
    mode: selectedPreset.value === 'realtime' ? 'realtime' : undefined,
  })
}
</script>

<template>
  <n-drawer :show="show" width="min(1120px, 96vw)" placement="right" @update:show="emit('update:show', $event)">
    <n-drawer-content :closable="false" body-content-style="padding: 18px 18px 20px; background: var(--shore-surface)">
      <section class="detail-panel">
        <header class="detail-summary">
          <div class="detail-summary__top">
            <div class="detail-summary__identity">
              <CountryFlag :country-code="metric?.countryCode" :title="`服务站所在国家/地区：${locationLabel}`" :size="20" />
              <h2 class="detail-summary__title metric-value">{{ metric?.name ?? '服务器详情' }}</h2>
            </div>

            <div class="action-strip detail-summary__actions">
              <n-tag size="small" :type="metric?.status === 1 ? 'success' : 'error'">{{ statusLabel(metric?.status ?? 0) }}</n-tag>
              <n-tag size="small" type="info">{{ connectionLabel(metric?.connType ?? 0) }}</n-tag>
              <n-tag
                size="small"
                class="detail-summary__close-tag"
                role="button"
                tabindex="0"
                @click="emit('update:show', false)"
                @keydown.enter="emit('update:show', false)"
                @keydown.space.prevent="emit('update:show', false)"
              >
                关闭
              </n-tag>
            </div>
          </div>

          <dl class="detail-info-grid">
            <div class="detail-info-item">
              <dt class="detail-info-item__label">主机名</dt>
              <dd class="detail-info-item__value">{{ hostNameLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">系统名</dt>
              <dd class="detail-info-item__value">{{ osLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">系统架构</dt>
              <dd class="detail-info-item__value">{{ architectureLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">CPU 型号</dt>
              <dd class="detail-info-item__value">
                <n-tooltip trigger="hover">
                  <template #trigger>
                    <span class="detail-info-item__text detail-info-item__text--truncate">
                      {{ cpuModelPresentation.label }}
                    </span>
                  </template>
                  <span>{{ cpuModelPresentation.tooltip }}</span>
                </n-tooltip>
              </dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">核心数量</dt>
              <dd class="detail-info-item__value">{{ cpuCoreSummaryLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">内存</dt>
              <dd class="detail-info-item__value">{{ memoryLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">GPU</dt>
              <dd class="detail-info-item__value">{{ gpuLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">累计入站流量</dt>
              <dd class="detail-info-item__value">{{ totalNetworkInLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">累计出站流量</dt>
              <dd class="detail-info-item__value">{{ totalNetworkOutLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">运行时间</dt>
              <dd class="detail-info-item__value">{{ uptimeLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">服务站所在国家/地区</dt>
              <dd class="detail-info-item__value">{{ locationLabel }}</dd>
            </div>
            <div class="detail-info-item">
              <dt class="detail-info-item__label">数据上报时间</dt>
              <dd class="detail-info-item__value">{{ reportTimeLabel }}</dd>
            </div>
          </dl>
        </header>

        <section class="detail-history">
          <header class="history-toolbar">
            <div class="section-title detail-history__title">性能监控</div>

            <div class="history-range">
              <n-tag
                v-for="preset in HISTORY_RANGE_PRESETS"
                :key="preset"
                size="small"
                :type="selectedPreset === preset ? 'info' : undefined"
                :bordered="selectedPreset !== preset"
                class="history-range__tag"
                role="button"
                tabindex="0"
                @click="selectedPreset = preset"
                @keydown.enter="selectedPreset = preset"
                @keydown.space.prevent="selectedPreset = preset"
              >
                {{ resolveHistoryRangeLabel(preset) }}
              </n-tag>
            </div>
          </header>

          <div v-if="selectedPreset === 'custom'" class="history-custom">
            <n-date-picker
              v-model:value="customRange"
              class="history-custom__picker"
              type="datetimerange"
              clearable
              :actions="['clear', 'confirm']"
              update-value-on-close
            />
          </div>

          <n-spin :show="dashboardStore.historyLoading">
            <div v-if="visibleHistory.length === 0" class="history-empty">
              <n-empty :description="emptyDescription" />
            </div>
            <div v-else class="trend-card-grid">
              <MetricTrendCard
                v-for="trend in trendCards"
                :key="trend.key"
                :title="trend.title"
                :value="trend.value"
                :note="trend.note"
                :labels="trendLabels"
                :value-type="trend.valueType"
                :series="trend.series"
              />
            </div>
          </n-spin>
        </section>
      </section>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped>
.detail-panel {
  display: grid;
  gap: 18px;
  min-height: 100%;
  background: var(--shore-surface);
  color: var(--shore-text);
}

.detail-summary {
  display: grid;
  gap: 18px;
}

.detail-summary__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.detail-summary__identity {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.detail-summary__title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
}

.detail-summary__actions {
  align-items: center;
  justify-content: flex-end;
}

.detail-summary__close-tag {
  cursor: pointer;
  user-select: none;
}

.detail-summary__close-tag:hover {
  opacity: 0.9;
}

.detail-summary__close-tag:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--shore-primary) 40%, white);
  outline-offset: 2px;
}

.detail-info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px 16px;
  margin: 0;
}

.detail-info-item {
  display: grid;
  gap: 6px;
  min-width: 0;
  padding-top: 14px;
  border-top: 1px solid var(--shore-border);
}

.detail-info-item__label {
  margin: 0;
  color: var(--shore-subtle);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.detail-info-item__value {
  margin: 0;
  color: var(--shore-text);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.5;
  word-break: break-word;
}

.detail-info-item__text {
  display: block;
}

.detail-info-item__text--truncate {
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.detail-history {
  display: grid;
  gap: 14px;
  min-width: 0;
  padding-top: 18px;
  border-top: 1px solid var(--shore-border);
}

.history-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.detail-history__title {
  font-size: 1.08rem;
}

.history-range {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.history-range__tag {
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.history-range__tag:hover {
  opacity: 0.92;
}

.history-range__tag:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--shore-primary) 40%, white);
  outline-offset: 2px;
}

.history-custom {
  display: flex;
  justify-content: flex-end;
}

.history-custom__picker {
  width: min(100%, 360px);
}

.history-custom__picker :deep(.n-base-selection),
.history-custom__picker :deep(.n-input),
.history-custom__picker :deep(.n-input__border),
.history-custom__picker :deep(.n-input__state-border) {
  border-radius: 0 !important;
}

.history-empty {
  min-height: 280px;
  display: grid;
  place-items: center;
}

.trend-card-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 960px) {
  .detail-info-grid,
  .trend-card-grid {
    grid-template-columns: 1fr;
  }

  .history-custom {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .detail-info-grid {
    grid-template-columns: 1fr;
  }

  .history-range__tag {
    flex: 1 1 calc(50% - 4px);
    justify-content: center;
  }
}
</style>
