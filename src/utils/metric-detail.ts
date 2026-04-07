import { DEFAULT_COUNTRY_CODE, normalizeCountryCode } from './flag.ts'
import { formatBytes } from './format.ts'

export interface CPUModelPresentation {
  label: string
  tooltip: string
  abbreviated: boolean
}

const DEFAULT_HOSTNAME_MAX_LENGTH = 24

const regionNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['zh-CN'], { type: 'region' })
    : null

const reportTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const cpuFamilyPattern = /\b(Intel|AMD|Apple|Xeon|EPYC|Ryzen|Threadripper|Celeron|Pentium|Atom|Core)\b/i

export function formatArchitectureValue(architecture?: string | null, virtualization?: string | null) {
  const normalizedArchitecture = architecture?.trim() || '未知架构'
  const normalizedVirtualization = normalizeVirtualizationLabel(virtualization)

  return normalizedVirtualization ? `${normalizedArchitecture} / ${normalizedVirtualization}` : normalizedArchitecture
}

export function buildCPUModelPresentation(cpuModel?: string | null, cpuSockets?: number | null): CPUModelPresentation {
  const normalizedCPUModel = normalizeWhitespace(cpuModel)
  if (!normalizedCPUModel) {
    return {
      label: '未采集',
      tooltip: '未采集',
      abbreviated: false,
    }
  }

  const fullLabel = appendSocketSuffix(normalizedCPUModel, cpuSockets)
  const abbreviatedBase = abbreviateCPUModel(normalizedCPUModel)

  if (abbreviatedBase && abbreviatedBase.length < normalizedCPUModel.length) {
    return {
      label: appendSocketSuffix(abbreviatedBase, cpuSockets),
      tooltip: fullLabel,
      abbreviated: true,
    }
  }

  return {
    label: fullLabel,
    tooltip: fullLabel,
    abbreviated: false,
  }
}

export function formatCPUModelValue(cpuModel?: string | null, cpuSockets?: number | null) {
  return buildCPUModelPresentation(cpuModel, cpuSockets).label
}

export function buildHostnamePresentation(hostname?: string | null, maxLength = DEFAULT_HOSTNAME_MAX_LENGTH): CPUModelPresentation {
  const normalizedHostname = normalizeWhitespace(hostname)
  if (!normalizedHostname) {
    return {
      label: '未采集主机名',
      tooltip: '未采集主机名',
      abbreviated: false,
    }
  }

  const normalizedMaxLength = normalizePositiveInt(maxLength) || DEFAULT_HOSTNAME_MAX_LENGTH
  if (normalizedHostname.length <= normalizedMaxLength) {
    return {
      label: normalizedHostname,
      tooltip: normalizedHostname,
      abbreviated: false,
    }
  }

  return {
    label: `${normalizedHostname.slice(0, Math.max(1, normalizedMaxLength - 3)).trimEnd()}...`,
    tooltip: normalizedHostname,
    abbreviated: true,
  }
}

export function formatCPUCoreSummary(
  cpuCores?: number | null,
  cpuThreads?: number | null,
  cpuPerformanceCores?: number | null,
  cpuEfficiencyCores?: number | null,
) {
  const normalizedCores = normalizePositiveInt(cpuCores)
  const normalizedThreads = normalizePositiveInt(cpuThreads)
  const normalizedPerformanceCores = normalizePositiveInt(cpuPerformanceCores)
  const normalizedEfficiencyCores = normalizePositiveInt(cpuEfficiencyCores)

  if (normalizedCores <= 0 && normalizedThreads <= 0) {
    return '未采集'
  }

  const parts: string[] = []

  if (normalizedCores > 0) {
    const hybridLabel =
      normalizedPerformanceCores > 0 &&
      normalizedEfficiencyCores > 0 &&
      normalizedPerformanceCores + normalizedEfficiencyCores === normalizedCores
        ? ` (${normalizedPerformanceCores}P+${normalizedEfficiencyCores}E)`
        : ''

    parts.push(`${normalizedCores}C${hybridLabel}`)
  }

  if (normalizedThreads > 0) {
    parts.push(`${normalizedThreads}T`)
  }

  return parts.join(' ')
}

export function formatSwapValue(swapUsed?: number | null, swapTotal?: number | null) {
  const normalizedSwapTotal = normalizePositiveNumber(swapTotal)
  if (normalizedSwapTotal <= 0) {
    return 'No Swap'
  }

  const normalizedSwapUsed = Math.min(normalizePositiveNumber(swapUsed), normalizedSwapTotal)
  return `${formatBytes(normalizedSwapUsed)} / ${formatBytes(normalizedSwapTotal)}`
}

export function formatMemoryWithSwapValue(
  memoryUsed?: number | null,
  memoryTotal?: number | null,
  swapUsed?: number | null,
  swapTotal?: number | null,
) {
  const memoryLabel = `${formatBytes(normalizePositiveNumber(memoryUsed))} / ${formatBytes(normalizePositiveNumber(memoryTotal))}`
  return `${memoryLabel} | ${formatSwapValue(swapUsed, swapTotal)}`
}

export function formatLocationValue(countryCode?: string | null) {
  const normalizedCountryCode = normalizeCountryCode(countryCode)
  if (normalizedCountryCode === DEFAULT_COUNTRY_CODE) {
    return '未知地区'
  }

  const localizedName = regionNames?.of(normalizedCountryCode)
  return localizedName ? `${localizedName} (${normalizedCountryCode})` : normalizedCountryCode
}

export function formatCollectedAtLabel(value?: string | null) {
  if (!value) {
    return '暂无上报'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '暂无上报'
  }

  return reportTimeFormatter.format(date).replace(',', '')
}

export function normalizeVirtualizationLabel(value?: string | null) {
  const normalized = value?.trim().toLowerCase() ?? ''

  switch (normalized) {
    case '':
    case 'none':
    case 'physical':
    case 'bare-metal':
    case 'baremetal':
      return ''
    case 'kvm':
    case 'qemu':
      return 'KVM'
    case 'openvz':
      return 'OpenVZ'
    case 'vmware':
      return 'VMware'
    case 'hyper-v':
    case 'hyperv':
    case 'microsoft':
      return 'Hyper-V'
    case 'virtualbox':
    case 'oracle':
      return 'VirtualBox'
    case 'docker':
    case 'container':
    case 'containerd':
    case 'podman':
    case 'lxc':
    case 'lxd':
    case 'systemd-nspawn':
    case 'wsl':
      return 'Container'
    default:
      return value?.trim() ?? ''
  }
}

function abbreviateCPUModel(value: string) {
  const normalizedValue = normalizeWhitespace(value)
  if (!cpuFamilyPattern.test(normalizedValue)) {
    return ''
  }

  let result = normalizedValue
    .replace(/[\u00AE\u2122]/g, '')
    .replace(/\((?:R|TM)\)/gi, ' ')
    .replace(/\bCPU\b/gi, ' ')
    .replace(/\bProcessor\b/gi, ' ')
    .replace(/\s*@\s*\d+(?:\.\d+)?\s*GHz\b/gi, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*GHz\b/gi, ' ')
    .replace(/\b\d+\s*-\s*Core\b/gi, ' ')
    .replace(/\b\d+\s+Core(?:s)?\b/gi, ' ')
    .replace(/\b\d+\s+Virtual\s+Core(?:s)?\b/gi, ' ')
    .replace(/\b\d+\s+vCPU(?:s)?\b/gi, ' ')

  result = normalizeWhitespace(result)
  return result && result !== normalizedValue ? result : ''
}

function appendSocketSuffix(value: string, cpuSockets?: number | null) {
  const normalizedValue = normalizeWhitespace(value)
  const normalizedSockets = Number(cpuSockets ?? 0)

  if (!normalizedValue) {
    return '未采集'
  }

  return normalizedSockets > 1 ? `${normalizedValue} x${normalizedSockets}` : normalizedValue
}

function normalizeWhitespace(value?: string | null) {
  return value?.replace(/\s+/g, ' ').trim() ?? ''
}

function normalizePositiveInt(value?: number | null) {
  const normalizedValue = Number(value ?? 0)
  if (!Number.isFinite(normalizedValue) || normalizedValue <= 0) {
    return 0
  }

  return Math.floor(normalizedValue)
}

function normalizePositiveNumber(value?: number | null) {
  const normalizedValue = Number(value ?? 0)
  if (!Number.isFinite(normalizedValue) || normalizedValue <= 0) {
    return 0
  }

  return normalizedValue
}
