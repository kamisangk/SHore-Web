import { httpClient } from '@/api/client'
import type { HistoryPoint, PublicConfigResponse, ServerMetric } from '@/types/dashboard'

export interface HistoryQueryParams {
  from?: string
  to?: string
  mode?: 'realtime'
}

export async function fetchPublicConfig() {
  const { data } = await httpClient.get<PublicConfigResponse>('/api/v1/config/public')
  return data
}

export async function fetchPublicMetrics() {
  const { data } = await httpClient.get<ServerMetric[]>('/api/v1/public/servers/metrics')
  return data
}

export async function fetchAdminMetrics() {
  const { data } = await httpClient.get<{ code: number; data: ServerMetric[] }>('/api/v1/admin/servers/metrics')
  return data.data
}

export async function fetchPublicHistory(serverId: string, params: HistoryQueryParams = {}) {
  const { data } = await httpClient.get<{ code: number; data: HistoryPoint[] }>(`/api/v1/public/servers/${serverId}/history`, {
    params,
  })
  return data.data
}

export async function fetchAdminHistory(serverId: string, params: HistoryQueryParams = {}) {
  const { data } = await httpClient.get<{ code: number; data: HistoryPoint[] }>(`/api/v1/admin/servers/${serverId}/history`, {
    params,
  })
  return data.data
}
