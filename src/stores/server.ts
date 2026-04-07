import { defineStore } from 'pinia'
import { ref } from 'vue'
import { createServer, deleteServer, fetchServers, updateServer } from '@/api/server'
import type { ServerRecord, UpsertServerPayload } from '@/types/server'

export const useServerStore = defineStore('server', () => {
  const servers = ref<ServerRecord[]>([])
  const loading = ref(false)

  async function loadServers() {
    loading.value = true
    try {
      servers.value = await fetchServers()
    } finally {
      loading.value = false
    }
  }

  async function create(payload: UpsertServerPayload) {
    await createServer(payload)
    await loadServers()
  }

  async function update(serverId: string, payload: UpsertServerPayload) {
    await updateServer(serverId, payload)
    await loadServers()
  }

  async function remove(serverId: string) {
    await deleteServer(serverId)
    await loadServers()
  }

  return {
    servers,
    loading,
    loadServers,
    create,
    update,
    remove,
  }
})
