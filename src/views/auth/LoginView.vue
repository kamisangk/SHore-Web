<script setup lang="ts">
import { reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LogIn } from 'lucide-vue-next'
import { NButton, NForm, NFormItem, NInput, useMessage } from 'naive-ui'

import ThemeToggle from '@/components/common/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const authStore = useAuthStore()

const form = reactive({
  username: '',
  password: '',
})

async function handleLogin() {
  try {
    await authStore.loginWithPassword(form.username, form.password)
    message.success('登录成功，正在进入控制台')
    router.push((route.query.redirect as string) || '/admin/dashboard')
  } catch (error) {
    console.error(error)
    message.error('登录失败，请检查账号密码或后端服务状态')
  }
}
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <div class="page-container">
        <div class="site-header__bar login-header__bar">
          <div class="brand-block">
            <div class="brand-mark">S</div>
            <div class="brand-title">SHore Login</div>
          </div>

          <div class="login-header__spacer" aria-hidden="true" />

          <div class="action-strip">
            <a href="/" class="site-header__utility-link">返回公共看板</a>
            <theme-toggle />
          </div>
        </div>
      </div>
    </header>

    <main class="page-container site-shell login-page">
      <section class="panel login-page__panel">
        <div class="panel-body login-page__body">
          <div style="display: grid; gap: 10px">
            <div class="eyebrow">Admin Login</div>
            <div class="section-title" style="font-size: 1.45rem">管理员登录</div>
            <div class="section-copy" style="margin: 0">登录后进入后台，继续管理服务器、查看实时监控和打开终端。</div>
          </div>

          <n-form label-placement="top">
            <n-form-item label="用户名">
              <n-input v-model:value.trim="form.username" placeholder="请输入用户名" />
            </n-form-item>
            <n-form-item label="密码">
              <n-input
                v-model:value="form.password"
                type="password"
                show-password-on="click"
                placeholder="请输入密码"
                @keyup.enter="handleLogin"
              />
            </n-form-item>

            <n-button type="primary" block size="large" :loading="authStore.pending" @click="handleLogin">
              <template #icon>
                <log-in :size="14" />
              </template>
              登录
            </n-button>
          </n-form>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.login-header__bar {
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding-bottom: 18px;
}

.login-header__spacer {
  min-width: 0;
}

.login-page {
  display: grid;
  gap: 20px;
}

.login-page__panel {
  width: min(100%, 520px);
  margin: 0 auto;
}

.login-page__body {
  display: grid;
  gap: 20px;
}

@media (max-width: 960px) {
  .login-header__bar {
    grid-template-columns: 1fr;
  }

  .login-header__spacer {
    display: none;
  }
}

@media (max-width: 640px) {
  .login-page__panel {
    width: 100%;
  }
}
</style>
