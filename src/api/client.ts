import axios from 'axios'
import { getApiBaseUrl } from '@/utils/runtime'

export const httpClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
})

httpClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('shore-token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
