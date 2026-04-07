<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { NAlert } from 'naive-ui'
import XtermPanel from '@/components/terminal/XtermPanel.vue'
import { useAuthStore } from '@/stores/auth'
import { useServerStore } from '@/stores/server'

const route = useRoute()
const authStore = useAuthStore()
const serverStore = useServerStore()

const serverId = computed(() => String(route.params.id ?? ''))
const serverRecord = computed(() => serverStore.servers.find((item) => item.id === serverId.value) ?? null)
const serverName = computed(() => serverRecord.value?.name ?? `节点 #${serverId.value}`)

onMounted(async () => {
  if (serverStore.servers.length === 0) {
    await serverStore.loadServers()
  }
})
</script>

<template>
  <div class="terminal-view">
    <section class="terminal-view__summary">
      <article class="panel terminal-view__summary-panel">
        <div class="panel-body" style="display: grid; gap: 10px">
          <div class="eyebrow">Terminal</div>
          <div class="section-title" style="font-size: 1.4rem">{{ serverName }}</div>
          <div class="section-copy" style="margin: 0">
            终端链路为 `SHore -> SSH -> PTY -> WebSocket`，适合在监控发现异常后立即进入排查。
          </div>
        </div>
      </article>

      <article class="panel terminal-view__summary-panel">
        <div class="panel-body" style="display: grid; gap: 10px">
          <div class="eyebrow">Session Info</div>
          <div class="inline-stat">
            <div class="inline-stat__label">连接目标</div>
            <div class="inline-stat__value">{{ serverRecord?.ipAddress ?? '等待服务器信息' }}</div>
            <div style="color: var(--shore-muted)">端口 {{ serverRecord?.sshPort ?? '--' }} / 用户 {{ serverRecord?.authUser ?? '--' }}</div>
          </div>
        </div>
      </article>
    </section>

    <n-alert type="info" :show-icon="false">
      前端会发送 `input` 与 `resize` 控制消息，后端再映射到 SSH 标准输入和窗口大小变更，确保浏览器与远端终端保持同步。
    </n-alert>

    <xterm-panel :server-id="serverId" :token="authStore.token" />
  </div>
</template>

<style scoped>
.terminal-view {
  display: grid;
  gap: 20px;
  min-width: 0;
}

.terminal-view__summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
  min-width: 0;
}

.terminal-view__summary-panel {
  min-width: 0;
}

@media (max-width: 960px) {
  .terminal-view__summary {
    grid-template-columns: 1fr !important;
  }
}
</style>
