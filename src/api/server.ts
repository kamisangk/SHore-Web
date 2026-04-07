import { httpClient } from '@/api/client'
import type { ServerListResponse, UpsertServerPayload } from '@/types/server'

export async function fetchServers() {
  const { data } = await httpClient.get<ServerListResponse>('/api/v1/admin/servers')
  return data.data
}

export async function createServer(payload: UpsertServerPayload) {
  const { data } = await httpClient.post('/api/v1/admin/servers', payload)
  return data
}

export async function updateServer(serverId: string, payload: UpsertServerPayload) {
  const { data } = await httpClient.put(`/api/v1/admin/servers/${serverId}`, payload)
  return data
}

export async function deleteServer(serverId: string) {
  const { data } = await httpClient.delete(`/api/v1/admin/servers/${serverId}`)
  return data
}
