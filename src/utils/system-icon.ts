export interface TextPresentation {
  label: string
  tooltip: string
  abbreviated: boolean
}

export type SystemIconKey =
  | 'alma-linux'
  | 'alpine-linux'
  | 'android'
  | 'arch-linux'
  | 'centos'
  | 'debian'
  | 'fedora'
  | 'kali-linux'
  | 'kubuntu'
  | 'linux'
  | 'linux-mint'
  | 'lubuntu'
  | 'macos'
  | 'mx-linux'
  | 'open-suse'
  | 'red-hat'
  | 'rocky-linux'
  | 'ubuntu'
  | 'void-linux'
  | 'windows'
  | 'xubuntu'
  | 'unknown'

const UNKNOWN_SYSTEM_LABEL = '未知系统'
const DEFAULT_SYSTEM_NAME_MAX_LENGTH = 31

// 按“更具体的发行版 -> 更通用的系统家族”顺序匹配，避免 Debian GNU/Linux 先命中 generic linux。
const distroMatchers: Array<{ key: SystemIconKey; patterns: string[] }> = [
  { key: 'alma-linux', patterns: ['almalinux', 'alma linux', 'alma'] },
  { key: 'alpine-linux', patterns: ['alpine linux', 'alpinelinux', 'alpine'] },
  { key: 'ubuntu', patterns: ['ubuntu'] },
  { key: 'debian', patterns: ['debian'] },
  { key: 'rocky-linux', patterns: ['rocky linux', 'rockylinux', 'rocky'] },
  { key: 'fedora', patterns: ['fedora'] },
  { key: 'centos', patterns: ['centos'] },
  { key: 'open-suse', patterns: ['opensuse', 'open suse', 'suse linux', 'suse'] },
  { key: 'arch-linux', patterns: ['arch linux', 'archlinux'] },
  { key: 'linux-mint', patterns: ['linux mint', 'linuxmint', 'mint'] },
  { key: 'kali-linux', patterns: ['kali linux', 'kalilinux', 'kali'] },
  { key: 'kubuntu', patterns: ['kubuntu'] },
  { key: 'lubuntu', patterns: ['lubuntu'] },
  { key: 'xubuntu', patterns: ['xubuntu'] },
  { key: 'mx-linux', patterns: ['mx linux', 'mxlinux'] },
  { key: 'void-linux', patterns: ['void linux', 'voidlinux'] },
  { key: 'red-hat', patterns: ['red hat', 'redhat', 'rhel'] },
  { key: 'windows', patterns: ['windows server', 'microsoft windows', 'windows', 'win'] },
  { key: 'macos', patterns: ['macos', 'mac os', 'os x', 'osx', 'darwin'] },
  { key: 'android', patterns: ['android'] },
  { key: 'linux', patterns: ['gnu/linux', 'linux'] },
]

export function normalizeSystemName(value?: string | null) {
  const normalizedValue = value?.replace(/\s+/g, ' ').trim()
  return normalizedValue || UNKNOWN_SYSTEM_LABEL
}

export function buildSystemNamePresentation(value?: string | null, maxLength = DEFAULT_SYSTEM_NAME_MAX_LENGTH): TextPresentation {
  const normalizedValue = normalizeSystemName(value)
  const normalizedMaxLength = normalizePositiveInt(maxLength) || DEFAULT_SYSTEM_NAME_MAX_LENGTH

  if (normalizedValue.length <= normalizedMaxLength) {
    return {
      label: normalizedValue,
      tooltip: normalizedValue,
      abbreviated: false,
    }
  }

  return {
    label: `${normalizedValue.slice(0, Math.max(1, normalizedMaxLength - 3)).trimEnd()}...`,
    tooltip: normalizedValue,
    abbreviated: true,
  }
}

export function resolveSystemIconKey(value?: string | null): SystemIconKey {
  const normalizedValue = normalizeSystemName(value).toLowerCase()
  if (normalizedValue === UNKNOWN_SYSTEM_LABEL) {
    return 'unknown'
  }

  for (const matcher of distroMatchers) {
    if (matcher.patterns.some((pattern) => matchesPattern(normalizedValue, pattern))) {
      return matcher.key
    }
  }

  return 'unknown'
}

function matchesPattern(systemName: string, pattern: string) {
  if (pattern === 'win') {
    return systemName.startsWith('win')
  }

  return systemName.includes(pattern)
}

function normalizePositiveInt(value?: number | null) {
  const normalizedValue = Number(value ?? 0)
  if (!Number.isFinite(normalizedValue) || normalizedValue <= 0) {
    return 0
  }

  return Math.floor(normalizedValue)
}
