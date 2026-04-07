<script setup lang="ts">
import { ArrowRight, Maximize2, Minimize2, Network } from 'lucide-vue-next'
import { NEmpty, NSpin } from 'naive-ui'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { buildGroupTabs, filterByGroup } from '@/components/admin/server-grouping'
import ThemeToggle from '@/components/common/ThemeToggle.vue'
import MetricHistoryDrawer from '@/components/dashboard/MetricHistoryDrawer.vue'
import ServerMetricCard from '@/components/dashboard/ServerMetricCard.vue'
import { useDashboardStore } from '@/stores/dashboard'
import type { ServerMetric } from '@/types/dashboard'
import { formatBytes, formatSpeed } from '@/utils/format'

const router = useRouter()
const dashboardStore = useDashboardStore()

const selectedMetric = ref<ServerMetric | null>(null)
const showHistory = ref(false)
const activeGroup = ref('ALL')
const isExpanded = ref(false)
const currentTime = ref('')
let timer: number | null = null

const siteName = computed(() => dashboardStore.siteName)
const groupTabs = computed(() => buildGroupTabs(dashboardStore.metrics))
const visibleMetrics = computed(() => filterByGroup(dashboardStore.metrics, activeGroup.value))

const totalTraffic = computed(() =>
  visibleMetrics.value.reduce((sum, item) => sum + item.totalNetworkIn + item.totalNetworkOut, 0),
)
const currentNetworkIn = computed(() => visibleMetrics.value.reduce((sum, item) => sum + item.networkIn, 0))
const currentNetworkOut = computed(() => visibleMetrics.value.reduce((sum, item) => sum + item.networkOut, 0))
const currentTrafficLabel = computed(
  () => `入 ${formatSpeed(currentNetworkIn.value)} / 出 ${formatSpeed(currentNetworkOut.value)}`,
)
const totalTrafficLabel = computed(() => formatBytes(totalTraffic.value))
const networkSummaryLabel = computed(
  () => `实时网络 ${currentTrafficLabel.value} · 累计流量 ${totalTrafficLabel.value}`,
)

const onlineCount = computed(() => visibleMetrics.value.filter((item) => item.status === 1).length)
const offlineCount = computed(() => visibleMetrics.value.filter((item) => item.status !== 1).length)

watch(groupTabs, (tabs) => {
  if (!tabs.includes(activeGroup.value)) {
    activeGroup.value = 'ALL'
  }
})

watch(siteName, (value) => {
  document.title = value
}, { immediate: true })

function updateCurrentTime() {
  currentTime.value = new Date().toLocaleString('zh-CN', { hour12: false })
}

onMounted(async () => {
  const enabled = await dashboardStore.initializePublicView()
  if (!enabled) {
    router.replace('/login')
    return
  }

  updateCurrentTime()
  timer = window.setInterval(updateCurrentTime, 1000)
  await dashboardStore.refreshMetrics()
  dashboardStore.connectDashboard()
})

onBeforeUnmount(() => {
  if (timer) {
    window.clearInterval(timer)
  }
  dashboardStore.disconnectDashboard()
})

function inspect(metric: ServerMetric) {
  selectedMetric.value = metric
  showHistory.value = true
}

function toggleExpanded() {
  isExpanded.value = !isExpanded.value
}
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <div :class="['page-container', { 'page-container--expanded': isExpanded }]">
        <div :class="['site-header__bar', { 'site-header__bar--expanded': isExpanded }]">
          <div class="brand-block">
            <div class="brand-mark">S</div>
            <div class="brand-title">{{ siteName }}</div>
          </div>

          <div class="site-header__status">
            <div class="status-pill status-pill--live">
              <span class="status-pill__signal" />
              <span class="status-pill__label">在线数</span>
              <span class="status-pill__value metric-value">{{ onlineCount }}</span>
            </div>
            <div class="status-pill" :class="offlineCount > 0 ? 'status-pill--danger' : 'status-pill--neutral'">
              <span
                class="status-pill__signal"
                :class="offlineCount > 0 ? 'status-pill__signal--danger' : 'status-pill__signal--neutral'"
              />
              <span class="status-pill__label">离线数</span>
              <span class="status-pill__value metric-value">{{ offlineCount }}</span>
            </div>
            <div class="status-pill">
              <span class="status-pill__label">当前时间</span>
              <span class="status-pill__value metric-value">{{ currentTime }}</span>
            </div>
          </div>

          <div class="action-strip">
            <theme-toggle />
            <button type="button" class="site-header__button" @click="toggleExpanded">
              <span>{{ isExpanded ? '收起' : '展开' }}</span>
              <component :is="isExpanded ? Minimize2 : Maximize2" :size="14" />
            </button>
            <button type="button" class="site-header__button site-header__button--primary" @click="router.push('/login')">
              <span>管理</span>
              <arrow-right :size="14" />
            </button>
          </div>
        </div>
      </div>
    </header>

    <main :class="['page-container', 'site-shell', 'public-dashboard', { 'page-container--expanded': isExpanded }]">
      <section class="panel">
        <div class="panel-body" style="display: grid; gap: 18px">
          <div class="server-status__header">
            <div>
              <div class="section-title" style="font-size: 1.4rem">服务器状态</div>
            </div>

            <div class="server-status__groups site-header__dock-nav" aria-label="公共面板分组">
              <button
                v-for="group in groupTabs"
                :key="group"
                type="button"
                class="dock-link"
                :class="{ 'dock-link--active': activeGroup === group }"
                :title="group"
                @click="activeGroup = group"
              >
                {{ group }}
              </button>
            </div>
          </div>

          <div class="server-status__summary">
            <div style="display: inline-flex; align-items: center; gap: 8px">
              <network :size="14" />
              <span class="server-status__summary-text">{{ networkSummaryLabel }}</span>
            </div>
          </div>

          <n-spin :show="dashboardStore.loading">
            <div v-if="visibleMetrics.length === 0" style="padding: 40px 0">
              <n-empty description="当前分组下没有可公开展示的服务器。" />
            </div>
            <div v-else :class="['metric-grid', isExpanded ? 'metric-grid--expanded' : 'metric-grid--compact']">
              <server-metric-card
                v-for="metric in visibleMetrics"
                :key="metric.id"
                :metric="metric"
                @inspect="inspect"
              />
            </div>
          </n-spin>
        </div>
      </section>
    </main>

    <metric-history-drawer v-model:show="showHistory" :metric="selectedMetric" />
  </div>
</template>

<style scoped>
.page-container,
.site-header__bar,
.metric-grid {
  transition:
    width 0.28s ease,
    max-width 0.28s ease,
    grid-template-columns 0.28s ease,
    gap 0.28s ease,
    transform 0.28s ease,
    opacity 0.28s ease;
}

.page-container--expanded {
  width: calc(100vw - 32px);
}

.site-header__bar--expanded {
  grid-template-columns: auto minmax(0, 1fr) auto;
}

.public-dashboard {
  display: grid;
  gap: 20px;
}

.server-status__header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  align-items: center;
}

.metric-grid--compact {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.metric-grid--expanded {
  grid-template-columns: repeat(auto-fit, minmax(320px, 360px));
  justify-content: center;
}

.server-status__summary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--shore-muted);
  text-align: right;
  white-space: nowrap;
}

.server-status__summary-text {
  font-family: 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif;
  letter-spacing: normal;
  line-height: 1.4;
}

@media (max-width: 1100px) {
  .metric-grid--compact {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .page-container--expanded {
    width: min(100vw - 20px, 100%);
  }

  .site-header__bar--expanded,
  .server-status__header {
    width: 100%;
    align-items: flex-start;
  }

  .metric-grid--compact,
  .metric-grid--expanded {
    grid-template-columns: 1fr;
  }

  .server-status__summary {
    text-align: left;
  }
}
</style>
