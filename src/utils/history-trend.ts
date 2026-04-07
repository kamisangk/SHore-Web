import type { HistoryPoint, ServerMetric } from '../types/dashboard.ts'

import type { HistoryQueryRange, HistoryRangePreset } from './history-range.ts'
import { formatBytes, formatCount, formatPercent, formatSpeed } from './format.ts'
import { formatSwapValue } from './metric-detail.ts'

export type TrendTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'offline'
export type TrendValueType = 'percent' | 'speed' | 'count'

export interface TrendSeriesValuePoint {
  value: number
  offline?: boolean
}

export type TrendSeriesValue = number | null | TrendSeriesValuePoint

export interface TrendCardSeries {
  key: string
  name: string
  values: TrendSeriesValue[]
  tone: TrendTone
}

export interface TrendCardDefinition {
  key: string
  title: string
  value: string
  note: string
  valueType: TrendValueType
  series: TrendCardSeries[]
}

export interface TrendHistoryPoint extends HistoryPoint {
  offline: boolean
}

const hourMinuteFormatter = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const hourMinuteSecondFormatter = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const monthDayHourMinuteFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const timelineMaxPointsMap: Record<HistoryRangePreset, number> = {
  realtime: 120,
  '1h': 240,
  '1d': 288,
  '7d': 336,
  custom: 336,
}

export function buildTrendTimeline(
  history: HistoryPoint[],
  preset: HistoryRangePreset = '1h',
  range?: Partial<HistoryQueryRange> | null,
) {
  const sortedHistory = [...history].sort((left, right) => getCollectedAtMs(left) - getCollectedAtMs(right))
  if (sortedHistory.length === 0) {
    return [] as TrendHistoryPoint[]
  }

  const stepMs = resolveTimelineStepMs(sortedHistory, preset, range)
  const timeline: TrendHistoryPoint[] = [toTimelinePoint(sortedHistory[0])]

  for (let index = 1; index < sortedHistory.length; index += 1) {
    const previous = sortedHistory[index - 1]
    const current = sortedHistory[index]

    timeline.push(...buildOfflineGap(previous, current, stepMs))
    timeline.push(toTimelinePoint(current))
  }

  return timeline
}

export function buildTrendLabels(history: Array<HistoryPoint | TrendHistoryPoint>, preset: HistoryRangePreset = '1h') {
  const formatter = resolveLabelFormatter(history, preset)
  return history.map((item) => formatter.format(new Date(item.collectedAt)))
}

export function buildMetricTrendCards(metric: ServerMetric | null, history: Array<HistoryPoint | TrendHistoryPoint>): TrendCardDefinition[] {
  const timeline = history.map((item) => toTimelinePoint(item))
  const latestOnlineHistory = [...timeline].reverse().find((item) => !item.offline)
  const swapAvailable = hasSwapData(metric, timeline)

  return [
    {
      key: 'cpu',
      title: 'CPU 趋势',
      value: metric ? formatPercent(metric.cpuUsage) : latestOnlineHistory ? formatPercent(latestOnlineHistory.cpuUsage) : '--',
      note: '处理器使用率',
      valueType: 'percent',
      series: buildSeriesWithOfflineOverlay(
        timeline,
        [
          {
            key: 'cpu',
            name: 'CPU',
            tone: 'primary',
            values: timeline.map((item) => (item.offline ? null : item.cpuUsage)),
          },
        ],
      ),
    },
    {
      key: 'memory',
      title: '内存趋势',
      value: buildMemoryTrendValue(metric, latestOnlineHistory, swapAvailable),
      note: buildMemoryTrendNote(metric, swapAvailable),
      valueType: 'percent',
      series: buildSeriesWithOfflineOverlay(timeline, buildMemoryTrendSeries(timeline, swapAvailable)),
    },
    {
      key: 'disk',
      title: '磁盘趋势',
      value: metric ? formatPercent(metric.diskUsage) : latestOnlineHistory ? formatPercent(latestOnlineHistory.diskUsage) : '--',
      note: metric ? `${formatBytes(metric.diskUsed)} / ${formatBytes(metric.diskTotal)}` : '磁盘占用率',
      valueType: 'percent',
      series: buildSeriesWithOfflineOverlay(
        timeline,
        [
          {
            key: 'disk',
            name: '磁盘',
            values: timeline.map((item) => (item.offline ? null : item.diskUsage)),
            tone: 'success',
          },
        ],
      ),
    },
    {
      key: 'network',
      title: '网络流量',
      value: metric
        ? `${formatSpeed(metric.networkIn)} / ${formatSpeed(metric.networkOut)}`
        : latestOnlineHistory
          ? `${formatSpeed(latestOnlineHistory.networkIn)} / ${formatSpeed(latestOnlineHistory.networkOut)}`
          : '--',
      note: '入站 / 出站',
      valueType: 'speed',
      series: buildSeriesWithOfflineOverlay(timeline, [
        {
          key: 'network-in',
          name: '入站',
          values: timeline.map((item) => (item.offline ? null : item.networkIn)),
          tone: 'accent',
        },
        {
          key: 'network-out',
          name: '出站',
          values: timeline.map((item) => (item.offline ? null : item.networkOut)),
          tone: 'success',
        },
      ]),
    },
    {
      key: 'connections',
      title: '连接数趋势',
      value: metric
        ? `${formatCount(metric.tcpConnections)} / ${formatCount(metric.udpConnections)}`
        : latestOnlineHistory
          ? `${formatCount(latestOnlineHistory.tcpConnections)} / ${formatCount(latestOnlineHistory.udpConnections)}`
          : '--',
      note: 'TCP / UDP',
      valueType: 'count',
      series: buildSeriesWithOfflineOverlay(timeline, [
        {
          key: 'tcp-connections',
          name: 'TCP',
          values: timeline.map((item) => (item.offline ? null : item.tcpConnections)),
          tone: 'primary',
        },
        {
          key: 'udp-connections',
          name: 'UDP',
          values: timeline.map((item) => (item.offline ? null : item.udpConnections)),
          tone: 'accent',
        },
      ]),
    },
    {
      key: 'processes',
      title: '进程数趋势',
      value: metric ? formatCount(metric.processCount) : latestOnlineHistory ? formatCount(latestOnlineHistory.processCount) : '--',
      note: '活动进程总数',
      valueType: 'count',
      series: buildSeriesWithOfflineOverlay(
        timeline,
        [
          {
            key: 'process-count',
            name: '进程数',
            values: timeline.map((item) => (item.offline ? null : item.processCount)),
            tone: 'success',
          },
        ],
      ),
    },
  ]
}

function buildMemoryTrendSeries(history: TrendHistoryPoint[], swapAvailable: boolean): TrendCardSeries[] {
  const series: TrendCardSeries[] = [
    {
      key: 'memory',
      name: '内存',
      values: history.map((item) => (item.offline ? null : item.memoryUsage)),
      tone: 'accent',
    },
  ]

  if (swapAvailable) {
    series.push({
      key: 'swap',
      name: 'SWAP',
      values: history.map((item) => (item.offline ? null : item.swapUsage)),
      tone: 'success',
    })
  }

  return series
}

function buildMemoryTrendValue(metric: ServerMetric | null, latestHistory: TrendHistoryPoint | undefined, swapAvailable: boolean) {
  const memoryValue = metric
    ? formatPercent(metric.memoryUsage)
    : latestHistory
      ? formatPercent(latestHistory.memoryUsage)
      : '--'

  if (!swapAvailable) {
    return memoryValue
  }

  const swapValue = metric
    ? formatPercent(metric.swapUsage)
    : latestHistory
      ? formatPercent(latestHistory.swapUsage)
      : '--'

  return `${memoryValue} / ${swapValue}`
}

function buildMemoryTrendNote(metric: ServerMetric | null, swapAvailable: boolean) {
  if (!metric) {
    return swapAvailable ? '内存 / SWAP 占用率' : '内存占用率'
  }

  const memoryLabel = `内存 ${formatBytes(metric.memoryUsed)} / ${formatBytes(metric.memoryTotal)}`
  if (!swapAvailable) {
    return `${memoryLabel} · No Swap`
  }

  return `${memoryLabel} · SWAP ${formatSwapValue(metric.swapUsed, metric.swapTotal)}`
}

function buildSeriesWithOfflineOverlay(history: TrendHistoryPoint[], series: TrendCardSeries[]): TrendCardSeries[] {
  if (!history.some((item) => item.offline)) {
    return series
  }

  const offlineOverlay: TrendCardSeries = {
    key: `${series[0]?.key ?? 'metric'}-offline`,
    name: '',
    values: history.map((item) => (item.offline ? { value: 0, offline: true } : null)),
    tone: 'offline',
  }

  return [
    ...series,
    offlineOverlay,
  ]
}

function buildOfflineGap(previous: HistoryPoint, current: HistoryPoint, stepMs: number) {
  const previousMs = getCollectedAtMs(previous)
  const currentMs = getCollectedAtMs(current)
  const offlinePoints: TrendHistoryPoint[] = []

  if (!Number.isFinite(previousMs) || !Number.isFinite(currentMs) || currentMs <= previousMs + stepMs * 1.5) {
    return offlinePoints
  }

  for (let cursor = previousMs + stepMs; cursor < currentMs - stepMs / 2; cursor += stepMs) {
    offlinePoints.push(createOfflinePoint(cursor))
  }

  return offlinePoints
}

function createOfflinePoint(timestamp: number): TrendHistoryPoint {
  return {
    collectedAt: new Date(timestamp).toISOString(),
    cpuUsage: 0,
    memoryUsage: 0,
    swapUsage: 0,
    diskUsage: 0,
    networkIn: 0,
    networkOut: 0,
    tcpConnections: 0,
    udpConnections: 0,
    processCount: 0,
    offline: true,
  }
}

function hasSwapData(metric: ServerMetric | null, history: TrendHistoryPoint[]) {
  return (metric?.swapTotal ?? 0) > 0 || history.some((item) => item.swapUsage > 0)
}

function resolveLabelFormatter(history: Array<HistoryPoint | TrendHistoryPoint>, preset: HistoryRangePreset) {
  if (preset === 'realtime') {
    return hourMinuteSecondFormatter
  }

  if (preset === '7d') {
    return monthDayHourMinuteFormatter
  }

  if (preset === 'custom') {
    if (history.length < 2) {
      return monthDayHourMinuteFormatter
    }

    const start = new Date(history[0].collectedAt).getTime()
    const end = new Date(history[history.length - 1].collectedAt).getTime()
    return end - start <= 24 * 60 * 60 * 1000 ? hourMinuteFormatter : monthDayHourMinuteFormatter
  }

  return hourMinuteFormatter
}

function resolveTimelineStepMs(
  history: HistoryPoint[],
  preset: HistoryRangePreset,
  range?: Partial<HistoryQueryRange> | null,
) {
  const totalRangeMs = resolveTotalRangeMs(history, preset, range)
  const densityFloorMs = Math.max(resolvePresetFloorMs(preset, totalRangeMs), Math.ceil(totalRangeMs / timelineMaxPointsMap[preset]))
  const inferredStepMs = resolveInferredStepMs(history)

  return Math.max(inferredStepMs, densityFloorMs)
}

function resolveInferredStepMs(history: HistoryPoint[]) {
  const positiveDeltas = history
    .slice(1)
    .map((item, index) => getCollectedAtMs(item) - getCollectedAtMs(history[index]))
    .filter((value) => Number.isFinite(value) && value > 0)
    .sort((left, right) => left - right)

  if (positiveDeltas.length < 2) {
    return 0
  }

  const lowerHalf = positiveDeltas.slice(0, Math.ceil(positiveDeltas.length / 2))
  return lowerHalf[lowerHalf.length - 1] ?? 0
}

function resolveTotalRangeMs(history: HistoryPoint[], preset: HistoryRangePreset, range?: Partial<HistoryQueryRange> | null) {
  const fromMs = parseTimeMs(range?.from)
  const toMs = parseTimeMs(range?.to)

  if (Number.isFinite(fromMs) && Number.isFinite(toMs) && toMs > fromMs) {
    return toMs - fromMs
  }

  if (history.length >= 2) {
    const start = getCollectedAtMs(history[0])
    const end = getCollectedAtMs(history[history.length - 1])
    if (end > start) {
      return end - start
    }
  }

  switch (preset) {
    case 'realtime':
      return 60 * 1000
    case '1h':
      return 60 * 60 * 1000
    case '1d':
      return 24 * 60 * 60 * 1000
    case '7d':
      return 7 * 24 * 60 * 60 * 1000
    case 'custom':
      return 24 * 60 * 60 * 1000
    default:
      return 60 * 60 * 1000
  }
}

function resolvePresetFloorMs(preset: HistoryRangePreset, totalRangeMs: number) {
  switch (preset) {
    case 'realtime':
      return 1000
    case '1h':
      return 15 * 1000
    case '1d':
      return 5 * 60 * 1000
    case '7d':
      return 30 * 60 * 1000
    case 'custom':
      if (totalRangeMs <= 60 * 60 * 1000) {
        return 15 * 1000
      }
      if (totalRangeMs <= 6 * 60 * 60 * 1000) {
        return 60 * 1000
      }
      if (totalRangeMs <= 24 * 60 * 60 * 1000) {
        return 5 * 60 * 1000
      }
      if (totalRangeMs <= 7 * 24 * 60 * 60 * 1000) {
        return 30 * 60 * 1000
      }
      return 60 * 60 * 1000
    default:
      return 60 * 1000
  }
}

function toTimelinePoint(history: HistoryPoint | TrendHistoryPoint): TrendHistoryPoint {
  return {
    ...history,
    offline: Boolean((history as TrendHistoryPoint).offline),
  }
}

function getCollectedAtMs(history: HistoryPoint) {
  return new Date(history.collectedAt).getTime()
}

function parseTimeMs(value?: string | null) {
  if (!value) {
    return Number.NaN
  }

  const parsed = new Date(value).getTime()
  return Number.isFinite(parsed) ? parsed : Number.NaN
}
