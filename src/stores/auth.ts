import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { login } from '@/api/auth'

const TOKEN_KEY = 'shore-token'
const USER_KEY = 'shore-user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref('')
  const user = ref<{ id: number; username: string } | null>(null)
  const pending = ref(false)

  const isAuthenticated = computed(() => token.value.length > 0)

  function hydrate() {
    token.value = localStorage.getItem(TOKEN_KEY) || ''
    const rawUser = localStorage.getItem(USER_KEY)
    try {
      user.value = rawUser ? JSON.parse(rawUser) : null
    } catch {
      token.value = ''
      user.value = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
  }

  async function loginWithPassword(username: string, password: string) {
    pending.value = true
    try {
      const response = await login(username, password)
      token.value = response.token
      user.value = response.user
      localStorage.setItem(TOKEN_KEY, response.token)
      localStorage.setItem(USER_KEY, JSON.stringify(response.user))
    } finally {
      pending.value = false
    }
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  return {
    token,
    user,
    pending,
    isAuthenticated,
    hydrate,
    loginWithPassword,
    logout,
  }
})
