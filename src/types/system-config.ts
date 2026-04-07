export interface SystemConfigOption {
  label: string
  value: string
}

export type SystemConfigInputType = 'switch' | 'text' | 'number' | 'select'

export interface SystemConfigRecord {
  configKey: string
  configValue: string
  defaultValue: string
  description: string
  group: string
  inputType: SystemConfigInputType
  options?: SystemConfigOption[]
}

export interface UpdateSystemConfigItem {
  configKey: string
  configValue: string
}
