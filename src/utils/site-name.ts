export const SITE_NAME_STORAGE_KEY = 'shore.site_name'

export function readCachedSiteName() {
  if (typeof window === 'undefined') {
    return ''
  }

  try {
    const cachedValue = window.localStorage.getItem(SITE_NAME_STORAGE_KEY)?.trim()
    return cachedValue || ''
  } catch {
    return ''
  }
}

export function writeCachedSiteName(value: string) {
  if (typeof window === 'undefined') {
    return
  }

  const normalizedValue = value.trim()

  try {
    if (!normalizedValue) {
      window.localStorage.removeItem(SITE_NAME_STORAGE_KEY)
      return
    }

    window.localStorage.setItem(SITE_NAME_STORAGE_KEY, normalizedValue)
  } catch {
    // 忽略本地存储异常，避免影响页面主流程。
  }
}
