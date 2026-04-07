<script setup lang="ts">
import { Network } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { NEmpty, NSpin } from 'naive-ui'

import { averageOf, buildGroupTabs, filterByGroup } from '@/components/admin/server-grouping'
import MetricHistoryDrawer from '@/components/dashboard/MetricHistoryDrawer.vue'
import OverviewStatCard from '@/components/dashboard/OverviewStatCard.vue'
import ServerMetricCard from '@/components/dashboard/ServerMetricCard.vue'
import { useAuthStore } from '@/stores/auth'
import { useDashboardStore } from '@/stores/dashboard'
import type { ServerMetric } from '@/types/dashboard'
import { formatBytes, formatPercent, formatSpeed } from '@/utils/format'

const authStore = useAuthStore()
const dashboardStore = useDashboardStore()

const selectedMetric = ref<ServerMetric | null>(null)
const showHistory = ref(false)
const activeGroup = ref('ALL')

const groupTabs = computed(() => buildGroupTabs(dashboardStore.metrics))
const visibleMetrics = computed(() => filterByGroup(dashboardStore.metrics, activeGroup.value))

const onlineCount = computed(() => visibleMetrics.value.filter((item) => item.status === 1).length)
const errorNodes = computed(() => visibleMetrics.value.filter((item) => item.status === 0).length)
const averageCPU = computed(() => averageOf(visibleMetrics.value.map((item) => item.cpuUsage)))
const averageMemory = computed(() => averageOf(visibleMetrics.value.map((item) => item.memoryUsage)))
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

const lastUpdated = computed(() => {
  const latestTimestamp = visibleMetrics.value.reduce((latest, item) => {
    const currentTimestamp = Date.parse(item.collectedAt)
    if (!Number.isFinite(currentTimestamp) || currentTimestamp <= latest) {
      return latest
    }

    return currentTimestamp
  }, 0)

  if (!latestTimestamp) {
    return '等待采样'
  }

  return new Date(latestTimestamp).toLocaleString('zh-CN', { hour12: false })
})

watch(groupTabs, (tabs) => {
  if (!tabs.includes(activeGroup.value)) {
    activeGroup.value = 'ALL'
  }
})

onMounted(async () => {
  await dashboardStore.refreshMetrics(true)
  dashboardStore.connectDashboard(authStore.token)
})

onBeforeUnmount(() => {
  dashboardStore.disconnectDashboard()
})

function inspect(metric: ServerMetric) {
  selectedMetric.value = metric
  showHistory.value = true
}
</script>

<template>
  <div class="admin-dashboard">
    <section class="panel">
      <div class="panel-body" style="display: grid; gap: 18px">
        <div class="dashboard-overview__header">
          <div class="dashboard-overview__intro">
            <div class="section-title" style="font-size: 1.4rem">实时运维总览</div>
            <div class="dashboard-overview__summary">
              <span>最近更新</span>
              <span class="metric-value">{{ lastUpdated }}</span>
            </div>
          </div>

          <div class="dashboard-overview__groups site-header__dock-nav" aria-label="监控总览分组">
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

        <div class="metric-grid dashboard-overview__grid">
          <overview-stat-card title="在线节点" :value="`${onlineCount}`" />
          <overview-stat-card title="离线节点" :value="`${errorNodes}`" />
          <overview-stat-card title="平均 CPU" :value="formatPercent(averageCPU)" />
          <overview-stat-card title="平均内存" :value="formatPercent(averageMemory)" />
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-body" style="display: grid; gap: 18px">
        <div class="dashboard-nodes__intro">
          <div class="section-title" style="font-size: 1.4rem">服务器状态</div>
          <div class="dashboard-nodes__summary">
            <div style="display: inline-flex; align-items: center; gap: 8px">
              <network :size="14" />
              <span class="dashboard-nodes__summary-text">{{ networkSummaryLabel }}</span>
            </div>
          </div>
        </div>

        <n-spin :show="dashboardStore.loading">
          <div v-if="visibleMetrics.length === 0" style="padding: 40px 0">
            <n-empty description="当前分组下没有可展示的节点数据。" />
          </div>
          <div v-else class="metric-grid dashboard-nodes__grid">
            <server-metric-card
              v-for="metric in visibleMetrics"
              :key="metric.id"
              :metric="metric"
              privileged
              @inspect="inspect"
            />
          </div>
        </n-spin>
      </div>
    </section>

    <metric-history-drawer v-model:show="showHistory" :metric="selectedMetric" privileged />
  </div>
</template>

<style scoped>
.admin-dashboard {
  display: grid;
  gap: 20px;
}

.dashboard-overview__header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  align-items: center;
}

.dashboard-overview__intro {
  display: grid;
  gap: 6px;
}

.dashboard-overview__groups {
  max-width: 100%;
}

.dashboard-overview__summary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--shore-muted);
  white-space: nowrap;
}

.dashboard-nodes__intro {
  display: grid;
  gap: 8px;
}

.dashboard-nodes__summary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--shore-muted);
  white-space: nowrap;
}

.dashboard-nodes__summary-text {
  font-family: 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif;
  letter-spacing: normal;
  line-height: 1.4;
}

.dashboard-overview__grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.dashboard-nodes__grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

@media (max-width: 1100px) {
  .dashboard-overview__grid,
  .dashboard-nodes__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .dashboard-overview__header {
    align-items: flex-start;
  }

  .dashboard-overview__grid,
  .dashboard-nodes__grid {
    grid-template-columns: 1fr;
  }

  .dashboard-overview__summary {
    white-space: normal;
  }

  .dashboard-nodes__summary {
    white-space: normal;
  }
}
</style>
