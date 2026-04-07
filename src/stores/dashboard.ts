import { defineStore } from 'pinia'
import { ref } from 'vue'

import { fetchAdminHistory, fetchAdminMetrics, fetchPublicConfig, fetchPublicHistory, fetchPublicMetrics } from '@/api/dashboard'
import type { HistoryPoint, ServerMetric } from '@/types/dashboard'
import { buildWebSocketUrl } from '@/utils/runtime'
import { readCachedSiteName, writeCachedSiteName } from '@/utils/site-name'

export interface FetchHistoryOptions {
  privileged?: boolean
  from?: string
  to?: string
  mode?: 'realtime'
}

export const useDashboardStore = defineStore('dashboard', () => {
  const publicEnabled = ref(true)
  const siteName = ref(readCachedSiteName())
  const loading = ref(false)
  const historyLoading = ref(false)
  const metrics = ref<ServerMetric[]>([])
  const history = ref<HistoryPoint[]>([])
  const historyRequestSerial = ref(0)
  const realtimeRevision = ref(0)
  const socket = ref<WebSocket | null>(null)
  const reconnectTimer = ref<ReturnType<typeof setTimeout> | null>(null)
  const reconnectToken = ref<string | undefined>()
  const manualDisconnect = ref(false)

  async function initializePublicView() {
    const response = await fetchPublicConfig()
    publicEnabled.value = response.data.public_view_enabled
    const resolvedSiteName = response.data.site_name?.trim() || siteName.value
    siteName.value = resolvedSiteName
    writeCachedSiteName(resolvedSiteName)
    return publicEnabled.value
  }

  async function refreshMetrics(privileged = false) {
    loading.value = true
    try {
      metrics.value = privileged ? await fetchAdminMetrics() : await fetchPublicMetrics()
      realtimeRevision.value += 1
    } finally {
      loading.value = false
    }
  }

  function clearReconnectTimer() {
    if (!reconnectTimer.value) {
      return
    }

    clearTimeout(reconnectTimer.value)
    reconnectTimer.value = null
  }

  function closeActiveSocket() {
    if (!socket.value) {
      return
    }

    const activeSocket = socket.value
    socket.value = null
    activeSocket.onclose = null
    activeSocket.onerror = null
    activeSocket.onmessage = null
    activeSocket.close()
  }

  function scheduleReconnect() {
    clearReconnectTimer()
    reconnectTimer.value = setTimeout(() => {
      reconnectTimer.value = null
      connectDashboard(reconnectToken.value)
    }, 3000)
  }

  function connectDashboard(token?: string) {
    reconnectToken.value = token
    manualDisconnect.value = false
    clearReconnectTimer()
    closeActiveSocket()

    const nextSocket = new WebSocket(buildWebSocketUrl('/ws/v1/dashboard', token))
    socket.value = nextSocket

    nextSocket.onmessage = (event) => {
      const payload = JSON.parse(event.data) as { type: string; data: ServerMetric[] }
      if (payload.type === 'metrics_update') {
        metrics.value = payload.data
        realtimeRevision.value += 1
      }
    }

    nextSocket.onerror = () => {
      nextSocket.close()
    }

    nextSocket.onclose = () => {
      if (socket.value === nextSocket) {
        socket.value = null
      }

      if (manualDisconnect.value) {
        return
      }

      scheduleReconnect()
    }
  }

  function disconnectDashboard() {
    manualDisconnect.value = true
    clearReconnectTimer()
    closeActiveSocket()
  }

  async function fetchHistory(serverId: string, options: FetchHistoryOptions = {}) {
    const { privileged = false, from, to, mode } = options
    const requestSerial = historyRequestSerial.value + 1
    historyRequestSerial.value = requestSerial
    const shouldShowLoading = mode !== 'realtime' || history.value.length === 0
    historyLoading.value = shouldShowLoading
    try {
      const params = { from, to, mode }
      const nextHistory = privileged ? await fetchAdminHistory(serverId, params) : await fetchPublicHistory(serverId, params)
      if (requestSerial !== historyRequestSerial.value) {
        return
      }

      history.value = nextHistory
    } finally {
      if (shouldShowLoading && requestSerial === historyRequestSerial.value) {
        historyLoading.value = false
      }
    }
  }

  return {
    publicEnabled,
    siteName,
    loading,
    historyLoading,
    metrics,
    history,
    realtimeRevision,
    initializePublicView,
    refreshMetrics,
    connectDashboard,
    disconnectDashboard,
    fetchHistory,
  }
})
