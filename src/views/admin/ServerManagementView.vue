<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Edit3, Info, Plus, TerminalSquare, Trash2 } from 'lucide-vue-next'
import { NButton, NDataTable, NEmpty, NPopover, NPopconfirm, NTag, NTooltip, useMessage, type DataTableColumns } from 'naive-ui'

import ServerFormModal from '@/components/admin/ServerFormModal.vue'
import { buildGroupTabs, filterByGroup, normalizeGroupName } from '@/components/admin/server-grouping'
import OverviewStatCard from '@/components/dashboard/OverviewStatCard.vue'
import { useServerStore } from '@/stores/server'
import type { ServerRecord, UpsertServerPayload } from '@/types/server'
import { connectionLabel, statusLabel } from '@/utils/format'

const router = useRouter()
const message = useMessage()
const serverStore = useServerStore()

const showModal = ref(false)
const submitting = ref(false)
const editingRecord = ref<ServerRecord | null>(null)
const activeGroup = ref('ALL')

onMounted(() => {
  void serverStore.loadServers()
})

const groupTabs = computed(() => buildGroupTabs(serverStore.servers))
const groupOptions = computed(() => groupTabs.value.filter((item) => item !== 'ALL'))
const visibleServers = computed(() => filterByGroup(serverStore.servers, activeGroup.value))

const totalServers = computed(() => visibleServers.value.length)
const onlineServers = computed(() => visibleServers.value.filter((item) => item.status === 1).length)
const sshServers = computed(() => visibleServers.value.filter((item) => item.connType === 0).length)
const liteAgentServers = computed(() => visibleServers.value.filter((item) => item.connType === 1).length)
const fullAgentServers = computed(() => visibleServers.value.filter((item) => item.connType === 2).length)

watch(groupTabs, (tabs) => {
  if (!tabs.includes(activeGroup.value)) {
    activeGroup.value = 'ALL'
  }
})

function buildCellPresentation(value: string | null | undefined, fallback: string, maxLength: number) {
  const normalizedValue = value?.replace(/\s+/g, ' ').trim() ?? ''
  if (!normalizedValue) {
    return {
      label: fallback,
      tooltip: fallback,
      abbreviated: false,
    }
  }

  if (normalizedValue.length <= maxLength) {
    return {
      label: normalizedValue,
      tooltip: normalizedValue,
      abbreviated: false,
    }
  }

  return {
    label: `${normalizedValue.slice(0, Math.max(1, maxLength - 3)).trimEnd()}...`,
    tooltip: normalizedValue,
    abbreviated: true,
  }
}

function renderTruncatedText(
  value: string | null | undefined,
  options: {
    fallback: string
    maxLength: number
    className?: string
    title?: string
  },
) {
  const presentation = buildCellPresentation(value, options.fallback, options.maxLength)
  const trigger = () =>
    h(
      'span',
      {
        class: ['server-table__truncate', options.className].filter(Boolean).join(' '),
        title: options.title ?? presentation.tooltip,
      },
      presentation.label,
    )

  if (!presentation.abbreviated) {
    return trigger()
  }

  return h(
    NTooltip,
    { trigger: 'hover' },
    {
      trigger,
      default: () => options.title ?? presentation.tooltip,
    },
  )
}

function renderGroupTag(groupName: string) {
  const normalizedGroupName = normalizeGroupName(groupName)

  return h(
    NTag,
    {
      size: 'small',
      bordered: false,
      type: normalizedGroupName ? 'primary' : 'default',
      title: normalizedGroupName || '未分组',
    },
    {
      default: () => normalizedGroupName || '未分组',
    },
  )
}

function renderActionButton(
  icon: typeof Edit3,
  label: string,
  type: 'primary' | 'info' | 'error',
  onClick?: () => void,
) {
  return h(
    NTooltip,
    { trigger: 'hover' },
    {
      trigger: () =>
        h(
          NButton,
          {
            size: 'small',
            tertiary: true,
            type,
            onClick,
          },
          {
            icon: () => h(icon, { size: 14 }),
          },
        ),
      default: () => label,
    },
  )
}

function formatInheritedString(value: string | null | undefined) {
  const normalized = value?.trim()
  return normalized ? normalized : '继承'
}

function formatInheritedSeconds(value: number | null | undefined) {
  return value === null || value === undefined ? '继承' : `${value}s`
}

function renderDetailPopover(row: ServerRecord) {
  const publicLabel = row.isPublic === 1 ? '公开' : row.isPublic === 0 ? '私密' : '继承'
  const details = [
    { label: '公开显示', value: publicLabel },
    { label: '操作系统平台', value: formatInheritedString(row.osPlatform) },
    { label: '操作系统版本', value: formatInheritedString(row.osVersion) },
    { label: 'SSH 超时时间 (秒)', value: formatInheritedSeconds(row.sshTimeout) },
    { label: 'SSH Keepalive 间隔 (秒)', value: formatInheritedSeconds(row.sshKeepaliveInterval) },
    { label: '指标采集间隔 (秒)', value: formatInheritedSeconds(row.metricCollectInterval) },
    { label: 'SSH 重连间隔 (秒)', value: formatInheritedSeconds(row.sshReconnectInterval) },
  ]

  return h(
    NPopover,
    {
      trigger: 'click',
      placement: 'bottom',
      showArrow: false,
      teleport: false,
      offset: 6,
    },
    {
      trigger: () => renderActionButton(Info, '详情', 'info'),
      default: () =>
        h(
          'div',
          { class: 'server-table__popover' },
          details.map((item) =>
            h('div', { class: 'server-table__popover-row' }, [
              h('span', { class: 'server-table__popover-key' }, `${item.label}：`),
              h('span', { class: 'server-table__popover-value' }, item.value),
            ]),
          ),
        ),
    },
  )
}

function renderStatusTag(row: ServerRecord) {
  const statusText = statusLabel(row.status)
  const latestError = row.lastError?.trim() ?? ''

  return h(
    NTooltip,
    { trigger: 'hover' },
    {
      trigger: () =>
        h(
          NTag,
          {
            size: 'small',
            type: row.status === 1 ? 'success' : 'error',
            bordered: false,
          },
          {
            default: () => statusText,
          },
        ),
      default: () =>
        h('div', { class: 'server-table__status-tooltip' }, [
          h('div', null, `最近状态：${statusText}`),
          ...(latestError ? [h('div', { class: 'server-table__status-tooltip-error' }, latestError)] : []),
        ]),
    },
  )
}

const columns: DataTableColumns<ServerRecord> = [
  {
    title: '名称',
    key: 'name',
    width: 180,
    align: 'center',
    render: (row) => renderTruncatedText(row.name, { fallback: '未命名服务器', maxLength: 22, className: 'server-table__strong' }),
  },
  {
    title: '分组',
    key: 'groupName',
    width: 120,
    align: 'center',
    render: (row) => renderGroupTag(row.groupName),
  },
  {
    title: '地址',
    key: 'address',
    width: 220,
    align: 'center',
    render: (row) =>
      h('div', { class: 'server-table__cell' }, [
        renderTruncatedText(row.ipAddress, {
          fallback: '未配置地址',
          maxLength: 24,
          className: 'server-table__mono server-table__strong',
        }),
      ]),
  },
  {
    title: '连接',
    key: 'connType',
    width: 96,
    align: 'center',
    render: (row) =>
      h(
        NTag,
        {
          size: 'small',
          type: 'info',
          bordered: false,
        },
        {
          default: () => connectionLabel(row.connType),
        },
      ),
  },
  {
    title: '状态',
    key: 'status',
    width: 92,
    align: 'center',
    render: (row) => renderStatusTag(row),
  },
  {
    title: '排序',
    key: 'displayIndex',
    width: 84,
    align: 'center',
    render: (row) => h('span', { class: 'server-table__index' }, `${row.displayIndex}`),
  },
  {
    title: '操作',
    key: 'actions',
    width: 168,
    align: 'center',
    render: (row) =>
      h('div', { class: 'server-table__actions' }, [
        renderDetailPopover(row),
        renderActionButton(Edit3, '编辑', 'primary', () => {
          editingRecord.value = row
          showModal.value = true
        }),
        renderActionButton(TerminalSquare, '终端', 'info', () => {
          void router.push(`/admin/terminal/${row.id}`)
        }),
        h(
          NPopconfirm,
          {
            onPositiveClick: async () => {
              try {
                await serverStore.remove(row.id)
                message.success('服务器已删除')
              } catch (error) {
                console.error(error)
                message.error('删除服务器失败')
              }
            },
          },
          {
            trigger: () => renderActionButton(Trash2, '删除', 'error'),
            default: () => '确认删除这个服务器吗？',
          },
        ),
      ]),
  },
]

async function handleSubmit(payload: UpsertServerPayload) {
  submitting.value = true
  try {
    if (editingRecord.value) {
      await serverStore.update(editingRecord.value.id, payload)
      message.success('服务器已更新')
    } else {
      await serverStore.create(payload)
      message.success('服务器已创建')
    }

    showModal.value = false
    editingRecord.value = null
  } catch (error) {
    console.error(error)
    message.error('保存服务器失败')
  } finally {
    submitting.value = false
  }
}

function handleCreate() {
  editingRecord.value = null
  showModal.value = true
}
</script>

<template>
  <div style="display: grid; gap: 20px">
    <section class="panel">
      <div class="panel-body" style="display: grid; gap: 18px">
        <div style="display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; flex-wrap: wrap">
          <div style="display: grid; gap: 10px; max-width: 760px">
            <div class="section-title">服务器管理</div>
          </div>

          <div class="action-strip">
            <n-button type="primary" @click="handleCreate">
              <template #icon>
                <Plus :size="14" />
              </template>
              新增服务器
            </n-button>
          </div>
        </div>

        <div class="theme-toggle">
          <button
            v-for="group in groupTabs"
            :key="group"
            type="button"
            class="theme-toggle__button"
            :class="{ 'theme-toggle__button--active': activeGroup === group }"
            :title="group"
            @click="activeGroup = group"
          >
            {{ group }}
          </button>
        </div>

        <div class="metric-grid server-management__stats">
          <overview-stat-card title="总数" :value="`${totalServers}`" />
          <overview-stat-card title="在线" :value="`${onlineServers}`" />
          <overview-stat-card title="SSH" :value="`${sshServers}`" />
          <overview-stat-card title="LiteAgent 预留" :value="`${liteAgentServers}`" />
          <overview-stat-card title="FullAgent 预留" :value="`${fullAgentServers}`" />
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-body" style="display: grid; gap: 16px">
        <div>
          <div class="section-title" style="font-size: 1.35rem; margin-top: 8px">服务器清单</div>
        </div>

        <div v-if="visibleServers.length === 0 && !serverStore.loading" style="padding: 40px 0">
          <n-empty description="当前分组下还没有服务器，切换分组或先新增一台试试。" />
        </div>

        <div v-else class="table-shell server-management__table">
          <n-data-table
            :columns="columns"
            :data="visibleServers"
            :loading="serverStore.loading"
            :bordered="false"
            size="small"
          />
        </div>
      </div>
    </section>

    <server-form-modal
      v-model:show="showModal"
      :model="editingRecord"
      :pending="submitting"
      :group-options="groupOptions"
      @submit="handleSubmit"
    />
  </div>
</template>

<style scoped>
.server-management__stats {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.server-management__table {
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.server-management__table :deep(.n-data-table-wrapper) {
  background: transparent !important;
  border-radius: 0 !important;
}

.server-management__table :deep(.n-data-table-base-table-header),
.server-management__table :deep(.n-data-table-base-table-body) {
  background: transparent !important;
}

.server-management__table :deep(.n-data-table-base-table-header) {
  box-shadow: none !important;
}

.server-management__table :deep(.n-data-table-thead) {
  background: transparent !important;
  box-shadow: none !important;
}

.server-management__table :deep(table) {
  table-layout: fixed;
  background: transparent;
  border-collapse: separate;
  border-spacing: 0;
}

.server-management__table :deep(.n-data-table-th) {
  color: var(--shore-muted);
  font-size: 0.78rem;
  font-weight: 700;
  padding-top: 0;
  padding-bottom: 12px;
  vertical-align: middle;
  text-align: center;
  background: transparent !important;
  box-shadow: none !important;
  border-radius: 0 !important;
  border-bottom: 1px solid color-mix(in srgb, var(--shore-text) 6%, transparent) !important;
}

.server-management__table :deep(.n-data-table-td) {
  padding-top: 16px;
  padding-bottom: 16px;
  vertical-align: middle;
  text-align: center;
  background: transparent !important;
  border-radius: 0 !important;
  border-bottom: 1px solid color-mix(in srgb, var(--shore-text) 6%, transparent) !important;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.server-management__table :deep(.n-data-table-tbody .n-data-table-tr:hover .n-data-table-td) {
  background: color-mix(in srgb, var(--shore-text) 2%, transparent) !important;
}

.server-management__table :deep(.n-data-table-tbody .n-data-table-tr:hover .n-data-table-td:first-child) {
  border-top-left-radius: 8px !important;
  border-bottom-left-radius: 8px !important;
}

.server-management__table :deep(.n-data-table-tbody .n-data-table-tr:hover .n-data-table-td:last-child) {
  border-top-right-radius: 8px !important;
  border-bottom-right-radius: 8px !important;
}

.server-management__table :deep(.n-data-table-tbody .n-data-table-tr:last-child .n-data-table-td) {
  border-bottom: none !important;
}

.server-table__cell {
  display: grid;
  gap: 4px;
  min-width: 0;
  justify-items: center;
  align-content: center;
  text-align: center;
}

.server-table__truncate {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

.server-table__strong {
  color: var(--shore-text);
  font-weight: 600;
}

.server-table__subtle {
  color: var(--shore-muted);
  font-size: 0.82rem;
}

.server-table__mono {
  font-family: 'JetBrains Mono', monospace;
}

.server-table__error {
  color: var(--shore-warning);
  font-size: 0.82rem;
}

.server-table__status-tooltip {
  display: grid;
  gap: 6px;
  max-width: 320px;
  white-space: normal;
  line-height: 1.5;
}

.server-table__status-tooltip-error {
  color: var(--shore-warning);
  font-size: 0.82rem;
  word-break: break-word;
}

.server-table__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 38px;
  min-height: 26px;
  padding: 0 9px;
  border: 1px solid var(--shore-border);
  border-radius: 999px;
  background: var(--shore-surface-soft);
  color: var(--shore-text);
  font-size: 0.8rem;
  font-weight: 700;
}

.server-table__actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-wrap: nowrap;
  min-width: max-content;
  white-space: nowrap;
}

.server-table__popover {
  display: grid;
  gap: 6px;
  max-width: 320px;
  min-width: 260px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--shore-surface-soft);
  border: 1px solid var(--shore-border);
  box-shadow: var(--shore-shadow);
  font-size: 0.82rem;
  line-height: 1.4;
}

.server-table__popover-row {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: start;
  column-gap: 10px;
}

.server-table__popover-key {
  display: inline-flex;
  align-items: center;
  color: var(--shore-muted);
  font-size: 0.78rem;
  white-space: nowrap;
}

.server-table__popover-value {
  color: var(--shore-text);
  font-weight: 600;
  min-width: 0;
  text-align: left;
  word-break: break-word;
}

@media (max-width: 1200px) {
  .server-management__stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .server-management__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .server-management__stats {
    grid-template-columns: 1fr;
  }
}
</style>
