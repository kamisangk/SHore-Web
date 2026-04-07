import { httpClient } from '@/api/client'
import type { SystemConfigRecord, UpdateSystemConfigItem } from '@/types/system-config'

export async function fetchSystemConfigs() {
  const { data } = await httpClient.get<{ code: number; data: SystemConfigRecord[] }>('/api/v1/admin/system-configs')
  return data.data
}

export async function updateSystemConfigs(items: UpdateSystemConfigItem[]) {
  const { data } = await httpClient.put<{ code: number; data: SystemConfigRecord[] }>('/api/v1/admin/system-configs', { items })
  return data.data
}
