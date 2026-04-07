<script setup lang="ts">
import { LogOut } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ThemeToggle from '@/components/common/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'
import { useSystemConfigStore } from '@/stores/system-config'

const authStore = useAuthStore()
const systemConfigStore = useSystemConfigStore()
const route = useRoute()
const router = useRouter()
const currentTime = ref('')
let timer: number | null = null

const navItems = computed(() => [
  { key: 'dashboard', to: '/admin/dashboard', label: '监控总览', match: '/admin/dashboard' },
  { key: 'servers', to: '/admin/servers', label: '服务器', match: '/admin/servers' },
  { key: 'system-settings', to: '/admin/system-settings', label: '系统设置', match: '/admin/system-settings' },
])

const displayName = computed(() => authStore.user?.username ?? 'admin')
const siteName = computed(() => systemConfigStore.appliedSiteName)

watch(siteName, (value) => {
  document.title = value
}, { immediate: true })

onMounted(async () => {
  if (systemConfigStore.appliedItems.length === 0) {
    await systemConfigStore.load()
  }

  updateTime()
  timer = window.setInterval(updateTime, 1000)
})

onBeforeUnmount(() => {
  if (timer) {
    window.clearInterval(timer)
  }
})

function updateTime() {
  currentTime.value = new Date().toLocaleString('zh-CN', { hour12: false })
}

function isActive(path: string) {
  return route.path.startsWith(path)
}

function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <div class="page-container">
        <div class="site-header__bar">
          <div class="brand-block">
            <div class="brand-mark">S</div>
            <div class="brand-title">{{ siteName }}</div>
          </div>

          <div class="site-header__status">
            <div class="status-pill">
              <span class="status-pill__label">当前登录</span>
              <span class="status-pill__value">{{ displayName }}</span>
            </div>
            <div class="status-pill">
              <span class="status-pill__label">当前时间</span>
              <span class="status-pill__value metric-value">{{ currentTime }}</span>
            </div>
            <div class="status-pill status-pill--live">
              <span class="status-pill__signal" />
              <span class="status-pill__label">运行状态</span>
              <span class="status-pill__value">运行中</span>
            </div>
          </div>

          <div class="action-strip">
            <a href="/" class="site-header__utility-link">公共看板</a>
            <theme-toggle />
            <button type="button" class="site-header__button site-header__button--danger" @click="handleLogout">
              <log-out :size="14" />
              <span>退出</span>
            </button>
          </div>
        </div>

        <nav class="site-header__dock" aria-label="后台导航">
          <div class="site-header__dock-nav">
            <router-link
              v-for="item in navItems"
              :key="item.key"
              :to="item.to"
              class="dock-link"
              :class="{ 'dock-link--active': isActive(item.match) }"
            >
              {{ item.label }}
            </router-link>
          </div>
        </nav>
      </div>
    </header>

    <main class="page-container site-shell">
      <router-view />
    </main>
  </div>
</template>

