const countFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 0,
})

export function formatPercent(value: number) {
  return `${value.toFixed(1)}%`
}

export function formatBytes(value: number) {
  if (!value) {
    return '0 B'
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let current = value
  let index = 0

  while (current >= 1024 && index < units.length - 1) {
    current /= 1024
    index += 1
  }

  return `${current.toFixed(index >= 2 ? 2 : 1)} ${units[index]}`
}

export function formatSpeed(value: number) {
  return `${formatBytes(value)}/s`
}

export function formatCount(value: number) {
  return countFormatter.format(Number.isFinite(value) ? Math.round(value) : 0)
}

export function formatUptime(seconds: number) {
  if (!seconds) {
    return '刚刚启动'
  }

  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const chunks: string[] = []

  if (days > 0) {
    chunks.push(`${days}天`)
  }
  if (hours > 0) {
    chunks.push(`${hours}小时`)
  }
  if (minutes > 0) {
    chunks.push(`${minutes}分钟`)
  }

  return chunks.join(' ') || `${seconds}秒`
}

export function statusLabel(status: number) {
  return status === 1 ? '在线' : '离线'
}

export function connectionLabel(connType: number) {
  switch (connType) {
    case 1:
      return 'Lite-Agent'
    case 2:
      return 'Agent'
    default:
      return 'SSH'
  }
}
