<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { NButton, NCollapseTransition, NForm, NFormItem, NInput, NInputNumber, NModal, NSelect } from 'naive-ui'

import { filterGroupOptions, hasExactGroupMatch, normalizeGroupName, resolveGroupNameForSubmit } from '@/components/admin/server-grouping'
import type { ServerRecord, UpsertServerPayload } from '@/types/server'

const props = defineProps<{
  show: boolean
  model?: ServerRecord | null
  pending?: boolean
  groupOptions?: string[]
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  submit: [payload: UpsertServerPayload]
}>()

const form = reactive<UpsertServerPayload>({
  name: '',
  groupName: '',
  ipAddress: '',
  sshPort: 22,
  authType: 1,
  authUser: 'root',
  authCredential: '',
  connType: 0,
  displayIndex: 0,
  isPublic: 1,
  sshTimeout: null,
  sshKeepaliveInterval: null,
  metricCollectInterval: null,
  realtimeCollectInterval: null,
  sshReconnectInterval: null,
})

const groupKeyword = ref('')
const groupDropdownOpen = ref(false)
const groupFieldRef = ref<HTMLElement | null>(null)
const isPrivateKeyVisible = ref(false)
const passwordCredential = ref('')
const privateKeyCredential = ref('')
const advancedSettingsExpanded = ref(false)

const title = computed(() => (props.model ? '编辑服务器' : '新增服务器'))
const isReservedConnection = computed(() => form.connType === 1 || form.connType === 2)
const isPasswordAuth = computed(() => form.authType === 1)
const activeCredential = computed(() => (form.authType === 1 ? passwordCredential.value : privateKeyCredential.value))
const authTypeOptions = [
  { label: '密码', value: 1 },
  { label: '私钥', value: 2 },
]
const isPublicOptions = [
  { label: '公开', value: 1 },
  { label: '私密', value: 0 },
]
const maskedPrivateKeyValue = computed(() =>
  privateKeyCredential.value
    .split(/\r?\n/)
    .map((line) => (line.trim() ? '*'.repeat(24) : ''))
    .join('\n'),
)

const groupSourceNames = computed(() =>
  Array.from(new Set([props.model?.groupName ?? '', ...(props.groupOptions ?? [])].map((item) => normalizeGroupName(item)).filter(Boolean))),
)

const groupDropdownOptions = computed(() => filterGroupOptions(groupSourceNames.value, groupKeyword.value))

const normalizedGroupKeyword = computed(() => normalizeGroupName(groupKeyword.value))

const groupCanCreate = computed(
  () => normalizedGroupKeyword.value.length > 0 && !hasExactGroupMatch(groupSourceNames.value, normalizedGroupKeyword.value),
)

const groupEmptyState = computed(() =>
  normalizedGroupKeyword.value ? '暂无匹配分组，可直接创建新分组。' : '暂无已有分组，可直接输入新的分组名称。',
)

watch(
  () => [props.model, props.show] as const,
  ([value, show]) => {
    if (!show && !value) {
      return
    }

    if (!value) {
      resetForm()
      return
    }

    form.name = value.name
    form.groupName = value.groupName ?? ''
    form.ipAddress = value.ipAddress
    form.sshPort = value.sshPort
    form.authType = value.authType
    form.authUser = value.authUser
    form.authCredential = value.authCredential
    form.connType = value.connType
    form.displayIndex = value.displayIndex
    form.isPublic = value.isPublic
    form.sshTimeout = value.sshTimeout ?? null
    form.sshKeepaliveInterval = value.sshKeepaliveInterval ?? null
    form.metricCollectInterval = value.metricCollectInterval ?? null
    form.realtimeCollectInterval = value.realtimeCollectInterval ?? null
    form.sshReconnectInterval = value.sshReconnectInterval ?? null
    passwordCredential.value = value.authType === 1 ? value.authCredential : ''
    privateKeyCredential.value = value.authType === 2 ? value.authCredential : ''
    groupKeyword.value = form.groupName
    groupDropdownOpen.value = false
    isPrivateKeyVisible.value = false
    advancedSettingsExpanded.value = false
  },
  { immediate: true },
)

watch(
  () => props.show,
  (show) => {
    if (!show) {
      groupDropdownOpen.value = false
      isPrivateKeyVisible.value = false
      advancedSettingsExpanded.value = false
    }
  },
)

watch(
  () => form.authType,
  () => {
    isPrivateKeyVisible.value = form.authType === 2 && !privateKeyCredential.value.trim()
  },
)

watch(
  () => form.connType,
  (connType) => {
    if (connType !== 0) {
      advancedSettingsExpanded.value = false
    }
  },
)

onMounted(() => {
  document.addEventListener('mousedown', handleGlobalPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleGlobalPointerDown)
})

function resetForm() {
  form.name = ''
  form.groupName = ''
  form.ipAddress = ''
  form.sshPort = 22
  form.authType = 1
  form.authUser = 'root'
  form.authCredential = ''
  form.connType = 0
  form.displayIndex = 0
  form.isPublic = 1
  form.sshTimeout = null
  form.sshKeepaliveInterval = null
  form.metricCollectInterval = null
  form.realtimeCollectInterval = null
  form.sshReconnectInterval = null
  passwordCredential.value = ''
  privateKeyCredential.value = ''
  groupKeyword.value = ''
  groupDropdownOpen.value = false
  isPrivateKeyVisible.value = false
  advancedSettingsExpanded.value = false
}

function openGroupDropdown() {
  groupDropdownOpen.value = true
}

function handleGroupInput(value: string) {
  groupKeyword.value = value
  form.groupName = value
  groupDropdownOpen.value = true
}

function handleSelectGroup(value: string) {
  const normalizedValue = normalizeGroupName(value)
  groupKeyword.value = normalizedValue
  form.groupName = normalizedValue
  groupDropdownOpen.value = false
}

function handleGlobalPointerDown(event: MouseEvent) {
  if (!groupFieldRef.value?.contains(event.target as Node)) {
    groupDropdownOpen.value = false
  }
}

function toggleAdvancedSettings() {
  advancedSettingsExpanded.value = !advancedSettingsExpanded.value
}

function handleSubmit() {
  const resolvedGroupName = resolveGroupNameForSubmit(groupKeyword.value)

  emit('submit', {
    ...form,
    name: form.name.trim(),
    groupName: resolvedGroupName,
    ipAddress: form.ipAddress.trim(),
    authUser: form.authUser.trim(),
    authCredential: activeCredential.value.trim(),
  })
}
</script>

<template>
  <n-modal :show="show" preset="card" style="width: min(760px, 92vw)" :title="title" @update:show="emit('update:show', $event)">
    <n-form label-placement="top">
      <div class="server-form-grid">
        <n-form-item label="服务器名称">
          <n-input v-model:value="form.name" placeholder="例如：生产区-北京-01" />
        </n-form-item>

        <n-form-item label="服务器分组">
          <div ref="groupFieldRef" class="group-field">
            <n-input
              :value="groupKeyword"
              clearable
              placeholder="选择或输入服务器分组"
              @update:value="handleGroupInput"
              @focus="openGroupDropdown"
              @click="openGroupDropdown"
            />

            <div v-if="groupDropdownOpen" class="group-field__menu">
              <button
                v-for="option in groupDropdownOptions"
                :key="option.value"
                type="button"
                class="group-field__option"
                :class="{ 'group-field__option--active': normalizedGroupKeyword === option.value }"
                @mousedown.prevent="handleSelectGroup(option.value)"
              >
                <span>{{ option.label }}</span>
                <span class="group-field__option-hint">已有分组</span>
              </button>

              <button
                v-if="groupCanCreate"
                type="button"
                class="group-field__option group-field__option--create"
                @mousedown.prevent="handleSelectGroup(normalizedGroupKeyword)"
              >
                <span>新建分组</span>
                <span class="group-field__option-hint">{{ normalizedGroupKeyword }}</span>
              </button>

              <div v-if="!groupDropdownOptions.length && !groupCanCreate" class="group-field__empty">
                {{ groupEmptyState }}
              </div>
            </div>
          </div>
        </n-form-item>

        <n-form-item label="显示排序">
          <n-input-number v-model:value="form.displayIndex" :min="0" style="width: 100%" />
        </n-form-item>

        <n-form-item label="公开显示">
          <n-select v-model:value="form.isPublic" :options="isPublicOptions" />
        </n-form-item>

        <n-form-item label="连接模式">
          <n-select
            v-model:value="form.connType"
            :options="[
              { label: 'SSH', value: 0 },
              { label: 'LiteAgent', value: 1 },
              { label: 'FullAgent', value: 2 },
            ]"
          />
        </n-form-item>

        <template v-if="!isReservedConnection">
          <n-form-item label="IP / 域名">
            <n-input v-model:value="form.ipAddress" placeholder="192.168.1.10" />
          </n-form-item>

          <n-form-item label="SSH 端口">
            <n-input-number v-model:value="form.sshPort" :min="1" :max="65535" style="width: 100%" />
          </n-form-item>

          <n-form-item label="SSH 用户">
            <n-input v-model:value="form.authUser" placeholder="root" />
          </n-form-item>

          <n-form-item label="认证方式">
            <n-select v-model:value="form.authType" :options="authTypeOptions" />
          </n-form-item>
        </template>
      </div>

      <n-form-item v-if="isReservedConnection" label="预留">
        <n-input value="预留" readonly disabled />
      </n-form-item>

      <template v-else>
        <n-form-item v-if="isPasswordAuth" label="SSH 密码">
          <n-input
            v-model:value="passwordCredential"
            type="password"
            show-password-on="click"
            placeholder="请输入服务器登录密码"
          />
        </n-form-item>

        <n-form-item v-else label="SSH 私钥">
          <div class="credential-field">
            <div class="credential-field__toolbar">
              <n-button text type="primary" @click="isPrivateKeyVisible = !isPrivateKeyVisible">
                {{ isPrivateKeyVisible ? '隐藏' : '显示' }}
              </n-button>
            </div>

            <n-input
              v-if="isPrivateKeyVisible"
              v-model:value="privateKeyCredential"
              type="textarea"
              placeholder="请输入 OpenSSH 私钥内容"
              :autosize="{ minRows: 5, maxRows: 9 }"
            />

            <n-input
              v-else
              :value="maskedPrivateKeyValue"
              type="textarea"
              placeholder="请输入 OpenSSH 私钥内容"
              :autosize="{ minRows: 5, maxRows: 9 }"
              readonly
            />
          </div>
        </n-form-item>

        <div class="advanced-settings">
          <button
            type="button"
            class="advanced-settings__toggle"
            :class="{ 'advanced-settings__toggle--expanded': advancedSettingsExpanded }"
            :aria-expanded="advancedSettingsExpanded"
            @click="toggleAdvancedSettings"
          >
            <span class="advanced-settings__heading">
              <span>高级配置</span>
            </span>
            <span class="advanced-settings__action">
              <span>{{ advancedSettingsExpanded ? '收起' : '展开' }}</span>
              <ChevronDown class="advanced-settings__icon" :size="14" />
            </span>
          </button>

          <n-collapse-transition :show="advancedSettingsExpanded">
            <div v-show="advancedSettingsExpanded" class="advanced-settings__panel">
              <div class="advanced-settings__grid">
                <n-form-item label="SSH 超时时间 (秒)">
                  <n-input-number v-model:value="form.sshTimeout" :min="1" style="width: 100%" />
                </n-form-item>

                <n-form-item label="SSH Keepalive 间隔 (秒)">
                  <n-input-number v-model:value="form.sshKeepaliveInterval" :min="1" style="width: 100%" />
                </n-form-item>

                <n-form-item label="指标采集间隔 (秒)">
                  <n-input-number v-model:value="form.metricCollectInterval" :min="1" style="width: 100%" />
                </n-form-item>

                <n-form-item label="SSH 重连间隔 (秒)">
                  <n-input-number v-model:value="form.sshReconnectInterval" :min="1" style="width: 100%" />
                </n-form-item>
              </div>
            </div>
          </n-collapse-transition>
        </div>
      </template>
    </n-form>

    <template #footer>
      <div class="modal-footer">
        <n-button @click="emit('update:show', false)">取消</n-button>
        <n-button type="primary" :loading="pending" @click="handleSubmit">保存服务器</n-button>
      </div>
    </template>
  </n-modal>
</template>

<style scoped>
.server-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.group-field {
  position: relative;
  width: 100%;
}

.group-field__menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 24;
  display: grid;
  gap: 4px;
  padding: 6px;
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid var(--shore-border);
  border-radius: 12px;
  background: var(--shore-surface);
  box-shadow: var(--shore-shadow);
}

.group-field__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 40px;
  padding: 0 12px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--shore-text);
  cursor: pointer;
  text-align: left;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.group-field__option:hover,
.group-field__option--active {
  background: color-mix(in srgb, var(--shore-text) 4%, transparent);
}

.group-field__option--create {
  color: var(--shore-accent);
}

.group-field__option-hint {
  color: var(--shore-muted);
  font-size: 0.78rem;
}

.group-field__empty {
  padding: 12px;
  color: var(--shore-muted);
  font-size: 0.84rem;
  line-height: 1.6;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.credential-field {
  display: grid;
  gap: 8px;
  width: 100%;
}

.credential-field__toolbar {
  display: flex;
  justify-content: flex-end;
}

.advanced-settings {
  display: grid;
  gap: 10px;
  margin-top: 4px;
}

.advanced-settings__toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--shore-border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--shore-surface) 92%, transparent);
  color: var(--shore-text);
  cursor: pointer;
  text-align: left;
  appearance: none;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.advanced-settings__toggle:hover,
.advanced-settings__toggle--expanded {
  background: color-mix(in srgb, var(--shore-text) 4%, var(--shore-surface));
}

.advanced-settings__heading {
  display: inline-flex;
  align-items: center;
}

.advanced-settings__action {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--shore-muted);
  font-size: 0.82rem;
  white-space: nowrap;
}

.advanced-settings__icon {
  transition: transform 0.2s ease;
}

.advanced-settings__toggle--expanded .advanced-settings__icon {
  transform: rotate(180deg);
}

.advanced-settings__panel {
  padding: 2px 2px 0;
}

.advanced-settings__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

@media (max-width: 768px) {
  .server-form-grid {
    grid-template-columns: 1fr;
  }

  .advanced-settings__grid {
    grid-template-columns: 1fr;
  }
}
</style>
