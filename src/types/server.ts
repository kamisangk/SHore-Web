export interface ServerRecord {
  id: string
  name: string
  groupName: string
  ipAddress: string
  sshPort: number
  authType: number
  authUser: string
  authCredential: string
  connType: number
  status: number
  displayIndex: number
  isPublic: number
  osPlatform: string
  osVersion: string
  sshTimeout: number | null
  sshKeepaliveInterval: number | null
  metricCollectInterval: number | null
  realtimeCollectInterval: number | null
  sshReconnectInterval: number | null
  lastError: string
  createdAt: string
  updatedAt: string
}

export interface ServerListResponse {
  code: number
  data: ServerRecord[]
}

export interface UpsertServerPayload {
  name: string
  groupName: string
  ipAddress: string
  sshPort: number
  authType: number
  authUser: string
  authCredential: string
  connType: number
  displayIndex: number
  isPublic: number
  sshTimeout: number | null
  sshKeepaliveInterval: number | null
  metricCollectInterval: number | null
  realtimeCollectInterval: number | null
  sshReconnectInterval: number | null
}
