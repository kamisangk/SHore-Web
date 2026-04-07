export const DEFAULT_COUNTRY_CODE = 'UN'
export const DEFAULT_COUNTRY_FLAG_ASSET = `/assets/flags/${DEFAULT_COUNTRY_CODE}.svg`

const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/

// 将接口返回的国家码统一收敛成两位大写码，便于直接映射本地旗帜资源。
export function normalizeCountryCode(value?: string | null) {
  const normalized = value?.trim().toUpperCase() ?? ''

  if (!COUNTRY_CODE_PATTERN.test(normalized)) {
    return DEFAULT_COUNTRY_CODE
  }

  return normalized
}

export function resolveCountryFlagAsset(value?: string | null) {
  return `/assets/flags/${normalizeCountryCode(value)}.svg`
}

export function resolveCountryLabel(value?: string | null) {
  const countryCode = normalizeCountryCode(value)
  return countryCode === DEFAULT_COUNTRY_CODE ? '未知地区' : countryCode
}
