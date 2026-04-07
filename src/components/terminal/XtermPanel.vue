<script setup lang="ts">
import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAppearanceStore } from '@/stores/appearance'
import { buildWebSocketUrl } from '@/utils/runtime'
import { TERMINAL_FONT_FAMILY, buildTerminalTheme } from './terminal-theme'

const props = defineProps<{
  serverId: string
  token: string
}>()

const appearanceStore = useAppearanceStore()
const surfaceRef = ref<HTMLDivElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const connectionState = ref<'connecting' | 'connected' | 'closed' | 'error'>('connecting')

let terminal: Terminal | null = null
let fitAddon: FitAddon | null = null
let socket: WebSocket | null = null
let resizeObserver: ResizeObserver | null = null

const connectionText = computed(() => {
  switch (connectionState.value) {
    case 'connected':
      return '已连接'
    case 'closed':
      return '连接已关闭'
    case 'error':
      return '连接异常'
    default:
      return '连接中'
  }
})

const connectionColor = computed(() => {
  switch (connectionState.value) {
    case 'connected':
      return 'var(--shore-success)'
    case 'closed':
      return 'var(--shore-warning)'
    case 'error':
      return 'var(--shore-danger)'
    default:
      return 'var(--shore-primary)'
  }
})

onMounted(() => {
  mountTerminal()
  connectTerminal()

  resizeObserver = new ResizeObserver(() => {
    window.requestAnimationFrame(() => {
      fitAddon?.fit()
      sendResize()
    })
  })

  if (surfaceRef.value) {
    resizeObserver.observe(surfaceRef.value)
  }
})

watch(
  () => appearanceStore.resolvedMode,
  () => {
    applyTerminalTheme()
  },
)

watch(
  () => props.serverId,
  () => {
    reconnectTerminal()
  },
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  disconnectTerminal()
  terminal?.dispose()
  terminal = null
  fitAddon = null
})

function mountTerminal() {
  if (!containerRef.value) {
    return
  }

  terminal = new Terminal({
    theme: buildTerminalTheme(appearanceStore.resolvedMode),
    fontFamily: TERMINAL_FONT_FAMILY,
    fontSize: 13,
    lineHeight: 1.35,
    cursorBlink: true,
    allowTransparency: false,
    convertEol: true,
  })

  fitAddon = new FitAddon()
  terminal.loadAddon(fitAddon)
  terminal.open(containerRef.value)
  fitAddon.fit()

  terminal.onData((data) => {
    socket?.send(JSON.stringify({ type: 'input', data }))
  })
}

function reconnectTerminal() {
  terminal?.reset()
  disconnectTerminal()
  connectTerminal()
}

function connectTerminal() {
  connectionState.value = 'connecting'
  const activeSocket = new WebSocket(buildWebSocketUrl(`/ws/v1/terminal/${props.serverId}`, props.token))
  socket = activeSocket

  activeSocket.onmessage = (event) => {
    if (socket !== activeSocket) {
      return
    }

    terminal?.write(event.data)
  }

  activeSocket.onopen = () => {
    if (socket !== activeSocket) {
      return
    }

    connectionState.value = 'connected'
    fitAddon?.fit()
    sendResize()
  }

  activeSocket.onclose = () => {
    if (socket !== activeSocket) {
      return
    }

    connectionState.value = 'closed'
  }

  activeSocket.onerror = () => {
    if (socket !== activeSocket) {
      return
    }

    connectionState.value = 'error'
  }
}

function disconnectTerminal() {
  if (socket) {
    socket.onopen = null
    socket.onmessage = null
    socket.onclose = null
    socket.onerror = null
    socket.close()
    socket = null
  }
}

function applyTerminalTheme() {
  if (!terminal) {
    return
  }

  terminal.options.theme = buildTerminalTheme(appearanceStore.resolvedMode)
}

function sendResize() {
  if (!terminal || !socket || socket.readyState !== WebSocket.OPEN) {
    return
  }

  socket.send(
    JSON.stringify({
      type: 'resize',
      cols: terminal.cols,
      rows: terminal.rows,
    }),
  )
}
</script>

<template>
  <section class="terminal-panel panel panel--plain">
    <div
      class="terminal-panel__header panel-body"
      style="display: flex; justify-content: space-between; gap: 16px; align-items: center; flex-wrap: wrap"
    >
      <div style="display: grid; gap: 6px">
        <div class="eyebrow">Session Status</div>
        <div class="metric-value" style="font-size: 1rem">Terminal / {{ props.serverId }}</div>
      </div>

      <div style="display: flex; align-items: center; gap: 10px; color: var(--shore-muted)">
        <span class="status-dot" :style="{ background: connectionColor }" />
        <span>{{ connectionText }}</span>
      </div>
    </div>

    <div ref="surfaceRef" class="terminal-panel__surface terminal-surface" style="border-top: 1px solid var(--shore-border)">
      <div ref="containerRef" class="terminal-panel__mount" />
    </div>
  </section>
</template>

<style scoped>
.terminal-panel {
  min-width: 0;
  overflow: hidden;
}

.terminal-panel__header {
  min-width: 0;
}

.terminal-panel__surface {
  height: clamp(420px, 72vh, 960px);
  min-width: 0;
  overflow: hidden;
}

.terminal-panel__mount {
  width: 100%;
  height: 100%;
  min-width: 0;
  padding: 16px;
  overflow: hidden;
}

.terminal-panel__mount :deep(.xterm) {
  width: 100%;
  height: 100%;
}

.terminal-panel__mount :deep(.xterm-viewport) {
  overflow-x: hidden !important;
}

.terminal-panel__mount :deep(.xterm-screen),
.terminal-panel__mount :deep(.xterm-scroll-area),
.terminal-panel__mount :deep(.xterm-helpers) {
  max-width: 100% !important;
}
</style>
