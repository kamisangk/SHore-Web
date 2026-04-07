import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { fetchSystemConfigs, updateSystemConfigs } from '@/api/system-config'
import type { SystemConfigRecord } from '@/types/system-config'
import { readCachedSiteName, writeCachedSiteName } from '@/utils/site-name'

export interface SystemConfigGroup {
  title: string
  items: SystemConfigRecord[]
}

export const useSystemConfigStore = defineStore('system-config', () => {
  const items = ref<SystemConfigRecord[]>([])
  const appliedItems = ref<SystemConfigRecord[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const appliedSiteName = computed(() => getAppliedValue('site_name', readCachedSiteName()))

  const groups = computed<SystemConfigGroup[]>(() => {
    const grouped = new Map<string, SystemConfigRecord[]>()

    for (const item of items.value) {
      const bucket = grouped.get(item.group) ?? []
      bucket.push(item)
      grouped.set(item.group, bucket)
    }

    return Array.from(grouped.entries()).map(([title, groupItems]) => ({
      title,
      items: groupItems,
    }))
  })

  async function load() {
    loading.value = true
    try {
      const records = await fetchSystemConfigs()
      items.value = cloneSystemConfigRecords(records)
      syncAppliedItems(records)
    } finally {
      loading.value = false
    }
  }

  async function save() {
    saving.value = true
    try {
      const records = await updateSystemConfigs(
        items.value.map(({ configKey, configValue }) => ({
          configKey,
          configValue,
        })),
      )
      items.value = cloneSystemConfigRecords(records)
      syncAppliedItems(records)
    } finally {
      saving.value = false
    }
  }

  function syncAppliedItems(records: SystemConfigRecord[]) {
    appliedItems.value = cloneSystemConfigRecords(records)
    writeCachedSiteName(appliedSiteName.value)
  }

  function getAppliedValue(configKey: string, fallback = '') {
    const matched = appliedItems.value.find((item) => item.configKey === configKey)?.configValue?.trim()
    return matched || fallback
  }

  return {
    items,
    appliedItems,
    appliedSiteName,
    groups,
    loading,
    saving,
    load,
    save,
  }
})

function cloneSystemConfigRecords(records: SystemConfigRecord[]) {
  return records.map((record) => ({
    ...record,
    options: record.options?.map((option) => ({ ...option })),
  }))
}
