<script setup lang="ts">
import { NButton, NEmpty, NInput, NInputNumber, NSelect, NSpin, NSwitch, useMessage, type SelectOption } from 'naive-ui'
import { computed, onMounted } from 'vue'

import { useSystemConfigStore } from '@/stores/system-config'
import type { SystemConfigRecord } from '@/types/system-config'

interface DisplayGroup {
  title: string
  copy: string
  items: Array<{ item: SystemConfigRecord; label: string; hint: string; suffix?: string; hideDefaultValue?: boolean }>
}

const GROUP_ORDER = ['站点与公共访问', '监控采集', 'SSH 连接'] as const

const CONFIG_META: Record<
  string,
  {
    label: string
    group: (typeof GROUP_ORDER)[number]
    hint: string
    suffix?: string
    minValue?: number
    hideDefaultValue?: boolean
  }
> = {
  public_view_enabled: {
    label: '公共面板',
    group: '站点与公共访问',
    hint: '控制未登录访问公共看板的开关状态。',
  },
  site_name: {
    label: '站点名称',
    group: '站点与公共访问',
    hint: '用于顶部栏、页面标题。',
  },
  tsdb_type: {
    label: '时序数据库',
    group: '监控采集',
    hint: '定义当前阶段的时序存储实现。默认值：不启用',
    hideDefaultValue: true,
  },
  metric_collect_interval: {
    label: '采集间隔',
    group: '监控采集',
    hint: '控制主机性能指标的采集频率。',
    suffix: '秒',
  },
  realtime_collect_interval: {
    label: '实时刷新间隔',
    group: '监控采集',
    hint: '控制公共看板、监控总览和实时图表的刷新频率。',
    suffix: '秒',
  },
  ssh_keepalive_interval: {
    label: 'SSH 探活间隔',
    group: 'SSH 连接',
    hint: '控制 Master 对 SSH 节点的探活周期。',
    suffix: '秒',
  },
  ssh_timeout: {
    label: 'SSH 超时',
    group: 'SSH 连接',
    hint: '控制 SSH 建连与执行的超时阈值。',
    suffix: '秒',
  },
  ssh_reconnect_interval: {
    label: 'SSH 重连间隔',
    group: 'SSH 连接',
    hint: '控制 SSH 失败后的再次尝试等待时间。',
    suffix: '秒',
    minValue: 0,
  },
}

const GROUP_COPY: Record<(typeof GROUP_ORDER)[number], string> = {
  站点与公共访问: '统一维护站点展示和公共访问策略，保持公开页与后台配置一致。',
  监控采集: '约束指标采样、实时刷新和时序存储策略，便于控制面板刷新节奏与历史数据颗粒度。',
  'SSH 连接': '集中管理 SSH 连接的全局阈值，节点未覆盖时默认继承这里的设置。',
}

const message = useMessage()
const systemConfigStore = useSystemConfigStore()

const displayGroups = computed<DisplayGroup[]>(() => {
  const grouped = new Map<(typeof GROUP_ORDER)[number], DisplayGroup>()

  for (const title of GROUP_ORDER) {
    grouped.set(title, {
      title,
      copy: GROUP_COPY[title],
      items: [],
    })
  }

  for (const item of systemConfigStore.items) {
    const meta = CONFIG_META[item.configKey] ?? {
      label: item.configKey,
      group: '站点与公共访问' as const,
      hint: item.description || '未提供说明',
    }

    grouped.get(meta.group)?.items.push({
      item,
      label: meta.label,
      hint: meta.hint,
      suffix: meta.suffix,
      hideDefaultValue: meta.hideDefaultValue,
    })
  }

  return GROUP_ORDER.map((title) => grouped.get(title)!).filter((group) => group.items.length > 0)
})

onMounted(() => {
  void systemConfigStore.load()
})

async function handleSave() {
  try {
    await systemConfigStore.save()
    message.success('系统设置已保存')
  } catch (error) {
    console.error(error)
    message.error('保存系统设置失败')
  }
}

function handleNumberChange(item: SystemConfigRecord, value: number | null) {
  item.configValue = String(value ?? Number(item.defaultValue || 0))
}

function resolveNumberMin(item: SystemConfigRecord) {
  return CONFIG_META[item.configKey]?.minValue ?? 1
}

function resolveSelectOptions(item: SystemConfigRecord): SelectOption[] {
  return (item.options ?? []).map((option) => ({
    label: option.label,
    value: option.value,
  }))
}
</script>

<template>
  <div class="system-settings">
    <section class="panel">
      <div class="panel-body system-settings__panel">
        <div class="system-settings__header">
          <div class="system-settings__intro">
            <div class="section-title" style="font-size: 1.4rem">系统设置</div>
            <div class="section-copy">
              统一维护站点展示、监控采集和 SSH 连接策略，保持后台与公共面板的行为一致。
            </div>
          </div>

          <div class="action-strip">
            <n-button type="primary" :loading="systemConfigStore.saving" @click="void handleSave()">保存设置</n-button>
          </div>
        </div>

        <n-spin :show="systemConfigStore.loading">
          <div v-if="displayGroups.length === 0" class="system-settings__empty">
            <n-empty description="当前还没有可编辑的系统设置项。" />
          </div>

          <div v-else class="system-settings__groups">
            <section v-for="group in displayGroups" :key="group.title" class="system-settings__group">
              <div class="system-settings__group-head">
                <div class="system-settings__group-title">{{ group.title }}</div>
                <div class="system-settings__group-copy">{{ group.copy }}</div>
              </div>

              <div class="system-settings__list">
                <div v-for="entry in group.items" :key="entry.item.configKey" class="system-settings__item">
                  <div class="system-settings__meta">
                    <div class="system-settings__name-row">
                      <span class="system-settings__name">{{ entry.label }}</span>
                      <span class="system-settings__key">{{ entry.item.configKey }}</span>
                    </div>
                    <div class="system-settings__desc">
                      {{ entry.hint }}
                      <span v-if="entry.item.defaultValue && !entry.hideDefaultValue" class="system-settings__default">
                        默认值：{{ entry.item.defaultValue }}{{ entry.suffix ? `，单位：${entry.suffix}` : '' }}
                      </span>
                    </div>
                  </div>

                  <div class="system-settings__control">
                    <n-switch
                      v-if="entry.item.inputType === 'switch'"
                      :value="entry.item.configValue === 'true'"
                      @update:value="entry.item.configValue = $event ? 'true' : 'false'"
                    />

                    <n-input
                      v-else-if="entry.item.inputType === 'text'"
                      v-model:value="entry.item.configValue"
                      class="system-settings__input"
                      clearable
                    />

                    <template v-else-if="entry.item.inputType === 'number'">
                      <n-input-number
                        :value="Number(entry.item.configValue)"
                        :min="resolveNumberMin(entry.item)"
                        :precision="0"
                        class="system-settings__input"
                        @update:value="handleNumberChange(entry.item, $event)"
                      />
                    </template>

                    <n-select
                      v-else
                      v-model:value="entry.item.configValue"
                      class="system-settings__select"
                      :options="resolveSelectOptions(entry.item)"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        </n-spin>
      </div>
    </section>
  </div>
</template>

<style scoped>
.system-settings {
  display: grid;
  gap: 20px;
}

.system-settings__panel {
  display: grid;
  gap: 18px;
}

.system-settings__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}

.system-settings__intro {
  display: grid;
  gap: 8px;
  max-width: 760px;
}

.system-settings__empty {
  padding: 40px 0;
}

.system-settings__groups {
  display: grid;
  gap: 14px;
}

.system-settings__group {
  display: grid;
  gap: 14px;
  padding: 16px;
  border: 1px solid var(--shore-border);
  border-radius: var(--shore-radius);
  background: var(--shore-surface-soft);
}

.system-settings__group-head {
  display: grid;
  gap: 6px;
}

.system-settings__group-title {
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.system-settings__group-copy {
  color: var(--shore-muted);
  font-size: 0.86rem;
  line-height: 1.6;
}

.system-settings__list {
  display: grid;
  gap: 10px;
}

.system-settings__item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  min-width: 0;
  padding-top: 12px;
  border-top: 1px solid var(--shore-border);
}

.system-settings__item:first-child {
  padding-top: 0;
  border-top: none;
}

.system-settings__meta {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.system-settings__name-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.system-settings__name {
  color: var(--shore-text);
  font-size: 0.95rem;
  font-weight: 700;
}

.system-settings__key {
  color: var(--shore-subtle);
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.76rem;
}

.system-settings__desc {
  color: var(--shore-muted);
  font-size: 0.84rem;
  line-height: 1.6;
}

.system-settings__default {
  margin-left: 8px;
}

.system-settings__control {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  min-width: 0;
}

.system-settings__input,
.system-settings__select {
  width: 220px;
}

@media (max-width: 768px) {
  .system-settings__item {
    grid-template-columns: 1fr;
    align-items: stretch;
  }

  .system-settings__control {
    justify-content: flex-start;
    flex-wrap: wrap;
  }

  .system-settings__input,
  .system-settings__select {
    width: min(100%, 280px);
  }
}
</style>
