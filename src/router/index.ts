import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'public-dashboard',
      component: () => import('@/views/public/PublicDashboardView.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue'),
    },
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/admin/dashboard',
        },
        {
          path: 'dashboard',
          name: 'admin-dashboard',
          component: () => import('@/views/admin/AdminDashboardView.vue'),
          meta: { requiresAuth: true },
        },
        {
          path: 'servers',
          name: 'admin-servers',
          component: () => import('@/views/admin/ServerManagementView.vue'),
          meta: { requiresAuth: true },
        },
        {
          path: 'system-settings',
          name: 'admin-system-settings',
          component: () => import('@/views/admin/SystemSettingsView.vue'),
          meta: { requiresAuth: true },
        },
        {
          path: 'terminal/:id',
          name: 'admin-terminal',
          component: () => import('@/views/admin/TerminalView.vue'),
          meta: { requiresAuth: true },
        },
      ],
    },
  ],
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.name === 'login' && authStore.isAuthenticated) {
    return { name: 'admin-dashboard' }
  }

  return true
})

export default router
