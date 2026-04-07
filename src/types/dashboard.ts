export interface ServerMetric {
  id: string
  name: string
  groupName: string
  status: number
  connType: number
  countryCode: string
  flagEmoji: string
  cpuUsage: number
  memoryUsage: number
  memoryUsed: number
  memoryTotal: number
  swapUsage: number
  swapUsed: number
  swapTotal: number
  diskUsage: number
  diskUsed: number
  diskTotal: number
  networkIn: number
  networkOut: number
  totalNetworkIn: number
  totalNetworkOut: number
  tcpConnections: number
  udpConnections: number
  processCount: number
  cpuModel: string
  cpuSockets: number
  cpuCores: number
  cpuThreads: number
  cpuPerformanceCores: number
  cpuEfficiencyCores: number
  gpuModel: string
  os: string
  hostname: string
  kernel: string
  architecture: string
  virtualization: string
  uptimeSec: number
  collectedAt: string
}

export interface HistoryPoint {
  collectedAt: string
  cpuUsage: number
  memoryUsage: number
  swapUsage: number
  diskUsage: number
  networkIn: number
  networkOut: number
  tcpConnections: number
  udpConnections: number
  processCount: number
  offline?: boolean
}

export interface PublicConfigResponse {
  code: number
  data: {
    public_view_enabled: boolean
    site_name: string
  }
}
