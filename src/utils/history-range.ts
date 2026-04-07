export type HistoryRangePreset = 'realtime' | '1h' | '1d' | '7d' | 'custom'

export interface HistoryRangeSelection {
  preset: HistoryRangePreset
  customRange?: [number, number] | null
}

export interface HistoryQueryRange {
  from: string
  to: string
}

export const HISTORY_RANGE_PRESETS: HistoryRangePreset[] = ['realtime', '1h', '1d', '7d', 'custom']

const presetDurationMap: Record<Exclude<HistoryRangePreset, 'custom'>, number> = {
  realtime: 60 * 1000,
  '1h': 60 * 60 * 1000,
  '1d': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
}

export function buildHistoryQueryRange(
  selection: HistoryRangeSelection,
  anchor: Date = new Date(),
): HistoryQueryRange | null {
  if (selection.preset === 'custom') {
    const customRange = normalizeCustomRange(selection.customRange)
    if (!customRange) {
      return null
    }

    return {
      from: new Date(customRange[0]).toISOString(),
      to: new Date(customRange[1]).toISOString(),
    }
  }

  const to = anchor.getTime()
  const from = to - presetDurationMap[selection.preset]

  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
  }
}

export function resolveHistoryRangeLabel(preset: HistoryRangePreset) {
  switch (preset) {
    case 'realtime':
      return '实时'
    case '1h':
      return '最近1小时'
    case '1d':
      return '单日'
    case '7d':
      return '7日'
    case 'custom':
      return '自定义'
    default:
      return preset
  }
}

export function resolveHistoryAnchor(collectedAt?: string | Date | null) {
  if (collectedAt instanceof Date && !Number.isNaN(collectedAt.getTime())) {
    return collectedAt
  }

  if (typeof collectedAt === 'string' && collectedAt.trim() !== '') {
    const parsed = new Date(collectedAt)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed
    }
  }

  return new Date()
}

function normalizeCustomRange(customRange?: [number, number] | null) {
  if (!customRange || customRange.length !== 2) {
    return null
  }

  const [start, end] = customRange
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return null
  }

  return start <= end ? [start, end] as const : [end, start] as const
}
