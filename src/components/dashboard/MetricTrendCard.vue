<script setup lang="ts">
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import type { EChartsCoreOption } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { useAppearanceStore } from '@/stores/appearance'
import type { TrendCardSeries, TrendTone, TrendValueType } from '@/utils/history-trend'
import { formatCount, formatSpeed } from '@/utils/format'

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

const props = defineProps<{
  title: string
  value: string
  note: string
  labels: string[]
  valueType: TrendValueType
  series: TrendCardSeries[]
}>()

const appearanceStore = useAppearanceStore()
const chartRef = ref<HTMLDivElement | null>(null)
const legendItems = computed(() => props.series.filter((item) => item.name))
const visibleSeriesCount = computed(() => legendItems.value.length || props.series.length)

let chart: echarts.ECharts | null = null

watch(
  () => [props.labels, props.series, appearanceStore.resolvedMode] as const,
  () => {
    renderChart()
  },
  { deep: true, immediate: true },
)

onMounted(() => {
  window.addEventListener('resize', resizeChart)
  renderChart()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart)
  chart?.dispose()
  chart = null
})

function resizeChart() {
  chart?.resize()
}

function renderChart() {
  if (!chartRef.value) {
    return
  }

  if (props.series.every((item) => item.values.length === 0)) {
    chart?.clear()
    return
  }

  chart ??= echarts.init(chartRef.value)
  chart.setOption(buildOption(), true)
  chart.resize()
}

function buildOption(): EChartsCoreOption {
  const styles = getComputedStyle(document.documentElement)
  const text = styles.getPropertyValue('--shore-text').trim()
  const border = styles.getPropertyValue('--shore-border').trim()
  const surface = styles.getPropertyValue('--shore-surface').trim()

  return {
    backgroundColor: 'transparent',
    animationDuration: 180,
    tooltip: {
      trigger: 'axis',
      appendToBody: true,
      backgroundColor: surface,
      borderColor: border,
      borderWidth: 1,
      textStyle: { color: text },
      formatter: (params: any) => buildTooltip(params),
    },
    grid: {
      top: 8,
      left: 4,
      right: 4,
      bottom: 6,
      containLabel: false,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      show: false,
      data: props.labels,
    },
    yAxis: {
      type: 'value',
      show: false,
      min: props.valueType === 'percent' || props.valueType === 'count' ? 0 : undefined,
      max: props.valueType === 'percent' ? 100 : undefined,
    },
    series: props.series.map((item) => ({
      color: resolveToneColor(item.tone),
      name: item.name,
      type: 'line',
      smooth: true,
      showSymbol: false,
      symbol: visibleSeriesCount.value > 1 ? 'circle' : 'none',
      symbolSize: visibleSeriesCount.value > 1 ? 5 : 0,
      lineStyle: {
        width: 2,
        color: resolveToneColor(item.tone),
      },
      itemStyle: {
        color: resolveToneColor(item.tone),
      },
      emphasis: {
        focus: 'series',
        lineStyle: {
          width: 2.4,
          color: resolveToneColor(item.tone),
        },
        itemStyle: {
          color: resolveToneColor(item.tone),
        },
      },
      areaStyle: {
        color: resolveToneColor(item.tone),
        opacity: resolveAreaOpacity(),
      },
      data: item.values,
    })),
  }
}

function buildTooltip(params: Array<{ axisValueLabel?: string; seriesName?: string; value?: number }>) {
  if (params.some((item: any) => item?.data?.offline)) {
    return `${params[0]?.axisValueLabel ?? ''}<br/>离线`
  }

  const rows = params
    .filter((item) => (item.seriesName ?? '').trim() !== '')
    .map((item: any) => `${item.seriesName ?? ''}: ${formatTooltipValue(resolveTooltipValue(item))}`)
    .join('<br/>')

  return `${params[0]?.axisValueLabel ?? ''}<br/>${rows}`
}

function formatTooltipValue(value: number) {
  switch (props.valueType) {
    case 'percent':
      return `${value.toFixed(1)}%`
    case 'count':
      return formatCount(value)
    default:
      return formatSpeed(value)
  }
}

function resolveToneColor(tone: TrendTone) {
  const styles = getComputedStyle(document.documentElement)

  switch (tone) {
    case 'accent':
      return styles.getPropertyValue('--shore-accent').trim()
    case 'success':
      return styles.getPropertyValue('--shore-success').trim()
    case 'warning':
      return styles.getPropertyValue('--shore-warning').trim()
    case 'danger':
      return styles.getPropertyValue('--shore-danger').trim()
    case 'offline':
      return styles.getPropertyValue('--shore-offline').trim()
    default:
      return styles.getPropertyValue('--shore-primary').trim()
  }
}

function resolveAreaOpacity() {
  return visibleSeriesCount.value > 1 ? 0.04 : 0.08
}

function resolveTooltipValue(item: { value?: number | number[]; data?: { value?: number } | number }) {
  if (typeof item.data === 'number') {
    return item.data
  }

  if (typeof item.data?.value === 'number') {
    return item.data.value
  }

  if (Array.isArray(item.value)) {
    return Number(item.value[item.value.length - 1] ?? 0)
  }

  return Number(item.value ?? 0)
}
</script>

<template>
  <article class="trend-card">
    <div class="trend-card__head">
      <div class="trend-card__headline">
        <div class="trend-card__title">{{ title }}</div>
        <div class="trend-card__value metric-value">{{ value }}</div>
      </div>

      <div v-if="legendItems.length > 1" class="trend-card__legend">
        <span v-for="item in legendItems" :key="item.key" class="trend-card__legend-item">
          <span class="trend-card__legend-dot" :style="{ background: resolveToneColor(item.tone) }" />
          {{ item.name }}
        </span>
      </div>
    </div>

    <div class="trend-card__note">{{ note }}</div>
    <div ref="chartRef" class="trend-card__chart" />
  </article>
</template>

<style scoped>
.trend-card {
  display: grid;
  gap: 10px;
  padding: 14px 16px 12px;
  background: var(--shore-surface-soft);
  border: 1px solid var(--shore-border);
  border-radius: 12px;
  box-shadow: var(--shore-shadow);
  min-width: 0;
}

.trend-card__headline {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.trend-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.trend-card__title {
  color: var(--shore-subtle);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.trend-card__value {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.35;
}

.trend-card__note {
  color: var(--shore-muted);
  font-size: 0.84rem;
  line-height: 1.45;
}

.trend-card__chart {
  width: 100%;
  height: 120px;
  border-radius: 10px;
  overflow: hidden;
  background: var(--shore-bg);
}

.trend-card__legend {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.trend-card__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--shore-muted);
  font-size: 0.78rem;
  white-space: nowrap;
}

.trend-card__legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  display: inline-block;
}
</style>
