import { httpClient } from '@/api/client'
import type { LoginResponse } from '@/types/auth'

export async function login(username: string, password: string) {
  const { data } = await httpClient.post<LoginResponse>('/api/v1/auth/login', {
    username,
    password,
  })
  return data
}
