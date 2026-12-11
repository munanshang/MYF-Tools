<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import html2canvas from 'html2canvas'
import { Message, Modal } from '@arco-design/web-vue'
import WechatPreview from '../../components/wechat/WechatPreview.vue'
import WechatFields from '../../components/wechat/WechatFields.vue'
import type {
  Appearance,
  ChatMessage,
  Party,
  PhoneModel,
  QuoteOption,
  Side,
} from '../../components/wechat/types'
import {
  DEFAULT_AVATAR,
  DEFAULT_ME_COLOR,
  DEFAULT_OTHER_COLOR,
  MSG_TYPES,
  createMessage,
  currentClock,
  hasRenderableContent,
  isQuotable,
  messageSummary,
  newId,
  quoteSummary,
  typeLabel,
} from '../../components/wechat/types'
import { CHAT_PRESETS, getPreset } from '../../components/wechat/presets'
import {
  buildStats,
  messagesToCsv,
  messagesToScript,
  parseScript,
  quoteOptionLabel,
} from '../../components/wechat/script'
import { copyText } from '../../utils/clipboard'

type TabId = 'edit' | 'look' | 'batch'

interface PreviewApi {
  rootEl: HTMLElement | null
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'edit', label: '对话', icon: '💬' },
  { id: 'look', label: '外观', icon: '📱' },
  { id: 'batch', label: '批量与导出', icon: '⚡' },
]

const MODEL_OPTIONS: { value: PhoneModel; label: string }[] = [
  { value: 'default', label: '默认（经典无刘海）' },
  { value: 'iphone15', label: 'iPhone 15 Pro（灵动岛）' },
  { value: 'iphone14', label: 'iPhone 14（刘海）' },
  { value: 'iphone8', label: 'iPhone 8（无刘海）' },
  { value: 'android', label: '安卓通用（居中挖孔）' },
  { value: 'xiaomi', label: '小米（居中单挖孔）' },
  { value: 'huawei', label: '华为（居中双挖孔）' },
]

const NETWORK_OPTIONS: { value: Appearance['network']; label: string }[] = [
  { value: 'wifi', label: 'WiFi' },
  { value: '5G', label: '5G' },
  { value: '4G', label: '4G' },
  { value: '3G', label: '3G' },
]

const SIGNAL_OPTIONS = [1, 2, 3, 4].map((n) => ({ value: n, label: `${n} 格` }))
const WIFI_OPTIONS = [1, 2, 3].map((n) => ({ value: n, label: `${n} 格` }))

const AVATAR_STYLES = [
  { emoji: '🙂', color: '#eef2ff' },
  { emoji: '🍬', color: '#fff1e6' },
  { emoji: '🐱', color: '#fef3c7' },
  { emoji: '🐶', color: '#e0f2fe' },
  { emoji: '🌻', color: '#fef9c3' },
  { emoji: '🍊', color: '#ffedd5' },
  { emoji: '🐼', color: '#f1f5f9' },
  { emoji: '🧋', color: '#fce7f3' },
]

function defaultAppearance(): Appearance {
  return {
    model: 'default',
    showStatusBar: true,
    time: '20:54',
    signal: 4,
    network: '5G',
    wifiBars: 3,
    showWifi: true,
    battery: 83,
    charging: false,
    earpiece: false,
    voiceMode: false,
    night: false,
    unread: 12,
    speed: '24.5 KB/s',
    title: '',
    bgImage: '',
  }
}

const activeTab = ref<TabId>('edit')
const exporting = ref(false)
const captureMode = ref(false)
const previewRef = ref<PreviewApi | null>(null)

const other = reactive<Party>({
  name: '甜甜',
  avatar: DEFAULT_AVATAR,
  emoji: '🍬',
  color: DEFAULT_OTHER_COLOR,
})

const me = reactive<Party>({
  name: '我',
  avatar: DEFAULT_AVATAR,
  emoji: '🙂',
  color: DEFAULT_ME_COLOR,
})

const appearance = reactive<Appearance>(defaultAppearance())

const messages = ref<ChatMessage[]>(getPreset('daily')?.build() || [])

const draft = reactive<ChatMessage>(
  createMessage({
    side: 'me',
    type: 'text',
    timeText: '今天 12:02',
  }),
)

const editingId = ref<string | null>(null)
const dragIndex = ref<number | null>(null)
const batchText = ref('')

const hasMessages = computed(() => messages.value.length > 0)

const sideName = (side: Side) => (side === 'me' ? me.name || '我' : other.name || '对方')

const quoteOptions = computed<QuoteOption[]>(() =>
  messages.value.filter(isQuotable).map((m) => {
    const name = sideName(m.side)
    return {
      id: m.id,
      name,
      text: quoteSummary(m),
      label: quoteOptionLabel(m, name),
    }
  }),
)

const editingMessage = computed(
  () => messages.value.find((m) => m.id === editingId.value) || null,
)

const editingQuotes = computed(() =>
  quoteOptions.value.filter((q) => q.id !== editingId.value),
)

const currentEditIndex = computed(() =>
  messages.value.findIndex((m) => m.id === editingId.value),
)

const stats = computed(() => buildStats(messages.value))

function addMessage() {
  if (!hasRenderableContent(draft)) {
    Message.warning(
      draft.type === 'image'
        ? '请先选择图片'
        : draft.type === 'sticker'
          ? '请选择一个表情'
          : draft.type === 'file'
            ? '请填写文件名'
            : '请输入内容',
    )
    return
  }
  if (
    (draft.type === 'redpacket' || draft.type === 'transfer') &&
    (!Number.isFinite(draft.amount) || draft.amount <= 0)
  ) {
    Message.warning('请填写大于 0 的金额')
    return
  }

  messages.value = [
    ...messages.value,
    createMessage({
      ...draft,
      id: newId(),
      quote: draft.quote ? { ...draft.quote } : null,
    }),
  ]

  const side = draft.side
  const type = draft.type
  Object.assign(draft, createMessage({ side, type }))
  editingId.value = null
}

function removeMessage(id: string) {
  messages.value = messages.value.filter((m) => m.id !== id)
  if (editingId.value === id) editingId.value = null
}

function moveMessage(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= messages.value.length) return
  const list = [...messages.value]
  const [item] = list.splice(index, 1)
  list.splice(target, 0, item)
  messages.value = list
}

function onDragStart(event: DragEvent, index: number) {
  dragIndex.value = index
  event.dataTransfer?.setData('text/plain', String(index))
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

function onDrop(event: DragEvent, index: number) {
  event.preventDefault()
  const from = dragIndex.value
  dragIndex.value = null
  if (from === null || from === index) return
  const list = [...messages.value]
  const [item] = list.splice(from, 1)
  list.splice(index, 0, item)
  messages.value = list
}

function clearMessages() {
  Modal.confirm({
    title: '清空全部对话？',
    content: '消息列表会被清空，此操作不可撤销。',
    okText: '清空',
    cancelText: '取消',
    onOk: () => {
      messages.value = []
      editingId.value = null
    },
  })
}

function toggleEdit(id: string) {
  editingId.value = editingId.value === id ? null : id
}

function applyPreset(id: string) {
  const preset = getPreset(id)
  if (!preset) return
  messages.value = preset.build()
  editingId.value = null
  activeTab.value = 'edit'
  Message.success(`已套用「${preset.title}」模板`)
}

function toggleClaim(id: string) {
  const msg = messages.value.find((m) => m.id === id)
  if (!msg) return
  msg.claimed = !msg.claimed
  Message.success(
    msg.type === 'transfer'
      ? msg.claimed
        ? '已标记为收款'
        : '已恢复为待收款'
      : msg.claimed
        ? '红包已领取'
        : '已恢复为未领取',
  )
}

function statusNow() {
  appearance.time = currentClock()
}

function readImageFile(file: File, maxMb: number, onOk: (url: string) => void) {
  if (!file.type.startsWith('image/')) {
    Message.warning('请选择图片文件')
    return
  }
  if (file.size > maxMb * 1024 * 1024) {
    Message.warning(`图片请小于 ${maxMb}MB`)
    return
  }
  const reader = new FileReader()
  reader.onload = () => onOk(String(reader.result || ''))
  reader.readAsDataURL(file)
}

function onAvatarFile(side: Side, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  readImageFile(file, 2, (url) => {
    if (side === 'me') me.avatar = url
    else other.avatar = url
  })
  input.value = ''
}

function randomAvatar(side: Side) {
  const target = side === 'me' ? me : other
  const pool = AVATAR_STYLES.filter(
    (item) => item.emoji !== target.emoji || item.color !== target.color,
  )
  const pick = pool[Math.floor(Math.random() * pool.length)] || AVATAR_STYLES[0]
  target.avatar = ''
  target.emoji = pick.emoji
  target.color = pick.color
}

function resetAvatar(side: Side) {
  const target = side === 'me' ? me : other
  target.avatar = DEFAULT_AVATAR
  target.emoji = side === 'me' ? '🙂' : '🍬'
  target.color = side === 'me' ? DEFAULT_ME_COLOR : DEFAULT_OTHER_COLOR
}

function onBgFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  readImageFile(file, 3, (url) => {
    appearance.bgImage = url
  })
  input.value = ''
}

function fillBatchSample() {
  batchText.value = [
    `我：在忙吗？`,
    `${other.name || '对方'}：刚开完会，怎么啦`,
    `我：[红包 88 恭喜发财]`,
    `${other.name || '对方'}：[语音 4] 转文字：刚结束，晚点说`,
    `我：[文件 项目方案.pdf 2.5MB]`,
    `我：[表情包 旺柴]`,
    `${other.name || '对方'}：[视频通话 05:32]`,
    `我：[时间 2026-12-11 20:15]`,
    `我：[引用 ${other.name || '对方'}：刚开完会，怎么啦] 那晚上一起吃饭？`,
  ].join('\n')
}

function applyBatch(mode: 'append' | 'replace') {
  const text = batchText.value.trim()
  if (!text) {
    Message.warning('请先粘贴对话脚本')
    return
  }
  const result = parseScript(text, {
    meName: me.name.trim() || '我',
    otherName: other.name.trim() || '对方',
  })
  if (!result.messages.length) {
    Message.warning(result.errors[0] || '没有解析到有效消息')
    return
  }
  messages.value =
    mode === 'replace' ? result.messages : [...messages.value, ...result.messages]
  activeTab.value = 'edit'
  editingId.value = null
  Message.success(
    `已${mode === 'replace' ? '替换为' : '追加'} ${result.messages.length} 条消息${
      result.errors.length ? `，${result.errors.length} 行已跳过` : ''
    }`,
  )
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type: mime }), filename)
}

function scriptText() {
  return messagesToScript(messages.value, me.name.trim() || '我', other.name.trim() || '对方')
}

async function copyScript() {
  await copyText(scriptText(), '对话脚本已复制')
}

function exportScript() {
  if (!hasMessages.value) {
    Message.warning('请先添加消息')
    return
  }
  downloadText(scriptText(), `wechat-script-${Date.now()}.txt`)
  Message.success('对话脚本已下载')
}

function exportCsv() {
  if (!hasMessages.value) {
    Message.warning('请先添加消息')
    return
  }
  const csv = messagesToCsv(messages.value, me.name.trim() || '我', other.name.trim() || '对方')
  downloadBlob(
    new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }),
    `wechat-chat-${Date.now()}.csv`,
  )
  Message.success('CSV 已下载')
}

async function waitForImages(el: HTMLElement) {
  const images = Array.from(el.querySelectorAll('img'))
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve()
            return
          }
          img.addEventListener('load', () => resolve(), { once: true })
          img.addEventListener('error', () => resolve(), { once: true })
        }),
    ),
  )
}

async function exportPng() {
  const el = previewRef.value?.rootEl
  if (!el) return
  if (!hasMessages.value) {
    Message.warning('请先添加消息')
    return
  }
  exporting.value = true
  captureMode.value = true
  try {
    await nextTick()
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    })
    await waitForImages(el)

    const canvas = await html2canvas(el, {
      backgroundColor: '#ededed',
      scale: 2,
      useCORS: true,
      logging: false,
      width: el.offsetWidth,
      height: el.scrollHeight,
      windowWidth: document.documentElement.clientWidth,
      windowHeight: document.documentElement.clientHeight,
    })
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `wechat-chat-${Date.now()}.png`
    a.click()
    Message.success('长图已导出')
  } catch {
    Message.error('导出失败，请重试或减少消息数量')
  } finally {
    captureMode.value = false
    exporting.value = false
  }
}

function resetAll() {
  Modal.confirm({
    title: '重置全部内容？',
    content: '角色、外观、消息和批量脚本都会恢复默认。',
    okText: '重置',
    cancelText: '取消',
    onOk: () => {
      other.name = '甜甜'
      other.avatar = DEFAULT_AVATAR
      other.emoji = '🍬'
      other.color = DEFAULT_OTHER_COLOR
      me.name = '我'
      me.avatar = DEFAULT_AVATAR
      me.emoji = '🙂'
      me.color = DEFAULT_ME_COLOR
      Object.assign(appearance, defaultAppearance())
      Object.assign(draft, createMessage({ side: 'me', type: 'text' }))
      messages.value = []
      batchText.value = ''
      editingId.value = null
      activeTab.value = 'edit'
    },
  })
}

function scrollToPreview() {
  document.querySelector('.wechat-preview-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function scrollToEditor() {
  document.querySelector('.wechat-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="tool-page wechat-tool">
    <header class="wx-hero">
      <div class="wx-hero-copy">
        <p class="wx-hero-eyebrow">微信对话生成器</p>
        <h1 class="wx-hero-title">复刻微信 8.x 的聊天记录长图</h1>
        <p class="wx-hero-desc">
          改头像、写对话、发红包转账、引用回复，右侧手机界面实时预览，一键导出长图。
        </p>
        <div class="wx-hero-tags">
          <span>12 类消息</span>
          <span>红包 / 转账</span>
          <span>引用回复</span>
          <span>机型与夜间模式</span>
          <span>纯本地生成</span>
        </div>
      </div>
      <div class="wx-hero-actions">
        <a-button class="wx-jump-preview" @click="scrollToPreview">查看预览</a-button>
        <a-button @click="applyPreset('daily')">套用示例</a-button>
        <a-button type="primary" :loading="exporting" @click="exportPng">导出 PNG 长图</a-button>
      </div>
    </header>

    <div class="wechat-layout">
      <section class="wechat-editor">
        <div class="wx-tabs">
          <button
            v-for="tab in TABS"
            :key="tab.id"
            type="button"
            class="wx-tab"
            :class="{ active: activeTab === tab.id }"
            @click="activeTab = tab.id"
          >
            <span class="wx-tab-icon">{{ tab.icon }}</span>
            {{ tab.label }}
          </button>
        </div>

        <!-- ══ 对话 ══ -->
        <template v-if="activeTab === 'edit'">
          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>聊天双方</h2>
                <p>第一个角色在左侧白色气泡，第二个角色在右侧绿色气泡。</p>
              </div>
            </div>

            <div class="party-grid">
              <div class="party-card">
                <div class="party-head">
                  <div
                    class="party-avatar"
                    :style="{ background: other.avatar ? '#f1f1f1' : other.color }"
                  >
                    <img v-if="other.avatar" :src="other.avatar" alt="对方头像" />
                    <span v-else>{{ other.emoji }}</span>
                  </div>
                  <div class="party-actions">
                    <label class="upload-btn">
                      上传头像
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        @change="onAvatarFile('other', $event)"
                      />
                    </label>
                    <button type="button" class="link-btn" @click="randomAvatar('other')">
                      随机
                    </button>
                    <button type="button" class="link-btn" @click="resetAvatar('other')">
                      重置
                    </button>
                  </div>
                </div>
                <a-input v-model="other.name" placeholder="对方昵称（标题栏）" allow-clear />
                <p class="party-hint">对方 · 左侧白气泡</p>
              </div>

              <div class="party-card">
                <div class="party-head">
                  <div
                    class="party-avatar"
                    :style="{ background: me.avatar ? '#f1f1f1' : me.color }"
                  >
                    <img v-if="me.avatar" :src="me.avatar" alt="我的头像" />
                    <span v-else>{{ me.emoji }}</span>
                  </div>
                  <div class="party-actions">
                    <label class="upload-btn">
                      上传头像
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        @change="onAvatarFile('me', $event)"
                      />
                    </label>
                    <button type="button" class="link-btn" @click="randomAvatar('me')">
                      随机
                    </button>
                    <button type="button" class="link-btn" @click="resetAvatar('me')">
                      重置
                    </button>
                  </div>
                </div>
                <a-input v-model="me.name" placeholder="我的昵称（仅编辑用）" allow-clear />
                <p class="party-hint">我 · 右侧绿气泡</p>
              </div>
            </div>
          </section>

          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>添加一条消息</h2>
                <p>选消息类型 → 填内容 → 加入对话，右侧预览会立即更新。</p>
              </div>
            </div>

            <div class="wx-type-row">
              <div class="wx-form-item">
                <span>消息类型</span>
                <a-select v-model="draft.type" size="medium" style="width: 100%">
                  <a-option v-for="item in MSG_TYPES" :key="item.value" :value="item.value">
                    {{ item.label }}
                  </a-option>
                </a-select>
              </div>
              <div class="wx-form-item">
                <span>发送人</span>
                <a-radio-group v-model="draft.side" type="button" size="small">
                  <a-radio value="other">对方</a-radio>
                  <a-radio value="me">我</a-radio>
                </a-radio-group>
              </div>
            </div>
            <p class="wx-hint wx-type-hint">
              {{ MSG_TYPES.find((t) => t.value === draft.type)?.hint }}
            </p>

            <div
              @keydown.ctrl.enter.prevent="addMessage"
              @keydown.meta.enter.prevent="addMessage"
            >
              <WechatFields :msg="draft" :quotes="quoteOptions" />
            </div>

            <div class="wx-draft-actions">
              <a-button type="primary" @click="addMessage">添加到对话</a-button>
              <span class="wx-hint">Ctrl / ⌘ + Enter 快速添加</span>
            </div>
          </section>

          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>已加入的对话 <span class="wx-count">{{ messages.length }}</span></h2>
                <p>拖动行可调整顺序；点 ✎ 就地修改，右侧预览同步变化。</p>
              </div>
              <a-button size="small" status="danger" :disabled="!messages.length" @click="clearMessages">
                清空
              </a-button>
            </div>

            <div v-if="messages.length" class="wx-msg-list">
              <div
                v-for="(msg, index) in messages"
                :key="msg.id"
                class="wx-msg-row"
                :class="{ editing: editingId === msg.id, dragging: dragIndex === index }"
                draggable="true"
                @dragstart="onDragStart($event, index)"
                @dragover.prevent
                @drop="onDrop($event, index)"
                @dragend="dragIndex = null"
              >
                <span class="wx-drag" title="拖动排序">⋮⋮</span>
                <span class="wx-msg-no">{{ index + 1 }}</span>
                <span class="wx-msg-who">{{ sideName(msg.side) }}</span>
                <span class="wx-msg-tag">{{ typeLabel(msg.type) }}</span>
                <span class="wx-msg-summary">{{ messageSummary(msg) }}</span>
                <span class="wx-msg-ops">
                  <button
                    type="button"
                    title="上移"
                    :disabled="index === 0"
                    @click.stop="moveMessage(index, -1)"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    title="下移"
                    :disabled="index === messages.length - 1"
                    @click.stop="moveMessage(index, 1)"
                  >
                    ↓
                  </button>
                  <button type="button" title="编辑" @click.stop="toggleEdit(msg.id)">✎</button>
                  <button
                    type="button"
                    class="danger"
                    title="删除"
                    @click.stop="removeMessage(msg.id)"
                  >
                    ✕
                  </button>
                </span>
              </div>

              <div v-if="editingMessage" class="wx-msg-editor">
                <div class="wx-msg-editor-head">
                  <span>编辑第 {{ currentEditIndex + 1 }} 条 · {{ typeLabel(editingMessage.type) }}</span>
                  <a-button size="mini" @click="editingId = null">完成</a-button>
                </div>
                <WechatFields
                  :msg="editingMessage"
                  :quotes="editingQuotes"
                  show-side
                />
              </div>
            </div>
            <p v-else class="wx-empty-list">
              还没有消息。可以在上面写一条，或到「批量与导出」套用示例模板。
            </p>
          </section>
        </template>

        <!-- ══ 外观 ══ -->
        <template v-else-if="activeTab === 'look'">
          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>手机外观</h2>
                <p>切换刘海、灵动岛与安卓挖孔，预览和导出同步生效。</p>
              </div>
            </div>
            <div class="wx-form-grid">
              <div class="wx-form-item">
                <span>机型</span>
                <a-select v-model="appearance.model" size="small">
                  <a-option v-for="opt in MODEL_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </a-option>
                </a-select>
              </div>
              <div class="wx-form-item">
                <span>聊天标题</span>
                <a-input
                  v-model="appearance.title"
                  size="small"
                  placeholder="默认取对方昵称"
                  allow-clear
                />
              </div>
              <div class="wx-form-item">
                <span>未读数</span>
                <a-input-number v-model="appearance.unread" :min="0" :max="99" size="small" />
              </div>
              <div class="wx-form-item">
                <span>状态栏时间</span>
                <div class="wx-inline-control">
                  <a-input v-model="appearance.time" size="small" placeholder="12:02" />
                  <a-button size="small" @click="statusNow">现在</a-button>
                </div>
              </div>
            </div>

            <div class="wx-switch-row">
              <a-checkbox v-model="appearance.showStatusBar">显示状态栏</a-checkbox>
              <a-checkbox v-model="appearance.showWifi">显示 WiFi</a-checkbox>
              <a-checkbox v-model="appearance.charging">充电中</a-checkbox>
              <a-checkbox v-model="appearance.earpiece">听筒模式</a-checkbox>
              <a-checkbox v-model="appearance.voiceMode">语音模式</a-checkbox>
              <a-checkbox v-model="appearance.night">夜间模式</a-checkbox>
            </div>
          </section>

          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>状态栏</h2>
                <p>信号、网络、电量与时间都会原样画进导出的长图。</p>
              </div>
            </div>
            <div class="wx-form-grid">
              <div class="wx-form-item">
                <span>手机信号</span>
                <a-select v-model="appearance.signal" size="small">
                  <a-option v-for="opt in SIGNAL_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </a-option>
                </a-select>
              </div>
              <div class="wx-form-item">
                <span>网络制式</span>
                <a-select v-model="appearance.network" size="small">
                  <a-option v-for="opt in NETWORK_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </a-option>
                </a-select>
              </div>
              <div class="wx-form-item">
                <span>WiFi 格数</span>
                <a-select
                  v-model="appearance.wifiBars"
                  size="small"
                  :disabled="appearance.network !== 'wifi' && !appearance.showWifi"
                >
                  <a-option v-for="opt in WIFI_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </a-option>
                </a-select>
              </div>
              <div class="wx-form-item">
                <span>电量</span>
                <div class="wx-inline-control">
                  <a-input-number v-model="appearance.battery" :min="1" :max="100" size="small" />
                  <span class="wx-unit">%</span>
                </div>
              </div>
              <div class="wx-form-item">
                <span>状态栏网速（安卓）</span>
                <a-input
                  v-model="appearance.speed"
                  size="small"
                  placeholder="例如：24.5 KB/s，留空隐藏"
                  allow-clear
                />
              </div>
            </div>
          </section>

          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>聊天背景</h2>
                <p>上传一张竖图替换默认灰底，建议尺寸不低于 390 × 844。</p>
              </div>
            </div>
            <div class="wx-upload-row">
              <label class="upload-btn">
                上传背景
                <input type="file" accept="image/*" hidden @change="onBgFile" />
              </label>
              <button
                v-if="appearance.bgImage"
                type="button"
                class="link-btn"
                @click="appearance.bgImage = ''"
              >
                清除自定义背景
              </button>
              <span class="wx-hint">图片只在本页内存中处理，不上传服务器</span>
            </div>
            <img
              v-if="appearance.bgImage"
              :src="appearance.bgImage"
              alt="聊天背景预览"
              class="wx-bg-thumb"
            />
          </section>
        </template>

        <!-- ══ 批量与导出 ══ -->
        <template v-else>
          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>示例模板</h2>
                <p>一键套用一段完整对话，再按需修改。</p>
              </div>
            </div>
            <div class="wx-preset-grid">
              <button
                v-for="preset in CHAT_PRESETS"
                :key="preset.id"
                type="button"
                class="wx-preset"
                @click="applyPreset(preset.id)"
              >
                <span class="wx-preset-emoji">{{ preset.emoji }}</span>
                <span class="wx-preset-title">{{ preset.title }}</span>
                <span class="wx-preset-desc">{{ preset.desc }}</span>
              </button>
            </div>
          </section>

          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>脚本批量导入</h2>
                <p>一行一条消息，写法是「角色：内容」；方括号表示红包、转账、语音、图片等特殊消息。</p>
              </div>
              <a-button size="small" @click="fillBatchSample">填入示例</a-button>
            </div>
            <a-textarea
              v-model="batchText"
              class="wx-batch-input"
              :auto-size="{ minRows: 8, maxRows: 16 }"
              placeholder="我：在忙吗？&#10;甜甜：刚开完会，怎么啦&#10;我：[红包 88 恭喜发财]&#10;甜甜：[语音 4] 转文字：刚结束，晚点说&#10;我：[文件 项目方案.pdf 2.5MB]&#10;我：[时间 2026-12-11 20:15]"
            />
            <div class="wx-draft-actions">
              <a-button type="primary" @click="applyBatch('append')">解析并追加</a-button>
              <a-button @click="applyBatch('replace')">替换当前对话</a-button>
              <a-button type="text" @click="batchText = ''">清空脚本</a-button>
            </div>
            <div class="wx-syntax">
              <p>支持：<code>[图片]</code>、<code>[表情包 旺柴]</code>、<code>[语音 3] 转文字：内容</code>、<code>[文件 报告.pdf 2.5MB]</code>、<code>[通话 05:32]</code>、<code>[视频通话 未接听]</code>、<code>[撤回]</code>、<code>[好友]</code>、<code>[红包 88 留言]</code>、<code>[转账 100 房租]</code>、<code>[时间 2026-12-11 20:15]</code>、<code>[系统] 文本</code>。</p>
              <p>引用写法：<code>[引用 甜甜：周末那个展还去吗] 我买了两张票</code>，解析后就是微信样式的灰色引用块 + 正文。</p>
            </div>
          </section>

          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>当前对话概况</h2>
                <p>导出前先核对条数、字数与红包转账合计。</p>
              </div>
            </div>
            <div class="wx-stats">
              <div class="wx-stat">
                <span class="wx-stat-value">{{ stats.count }}</span>
                <span class="wx-stat-label">消息条数</span>
              </div>
              <div class="wx-stat">
                <span class="wx-stat-value">{{ stats.chars }}</span>
                <span class="wx-stat-label">文字字数</span>
              </div>
              <div class="wx-stat">
                <span class="wx-stat-value">¥{{ stats.redpacketTotal.toFixed(2) }}</span>
                <span class="wx-stat-label">红包合计</span>
              </div>
              <div class="wx-stat">
                <span class="wx-stat-value">¥{{ stats.transferTotal.toFixed(2) }}</span>
                <span class="wx-stat-label">转账合计</span>
              </div>
              <div class="wx-stat">
                <span class="wx-stat-value">
                  {{ stats.images }} / {{ stats.stickers }} / {{ stats.voices }} / {{ stats.files }}
                </span>
                <span class="wx-stat-label">图片 / 表情 / 语音 / 文件</span>
              </div>
            </div>
          </section>

          <section class="wx-panel">
            <div class="wx-panel-head">
              <div>
                <h2>导出</h2>
                <p>长图、对话脚本和 CSV 表格都可以直接使用。</p>
              </div>
            </div>
            <div class="wx-export-grid">
              <button type="button" class="wx-export-card" :disabled="!hasMessages" @click="exportPng">
                <span class="wx-export-emoji">🖼️</span>
                <strong>PNG 长图</strong>
                <span>整段聊天，2 倍分辨率</span>
              </button>
              <button type="button" class="wx-export-card" :disabled="!hasMessages" @click="exportScript">
                <span class="wx-export-emoji">📄</span>
                <strong>对话脚本</strong>
                <span>纯文本，可再次导入</span>
              </button>
              <button type="button" class="wx-export-card" :disabled="!hasMessages" @click="copyScript">
                <span class="wx-export-emoji">📋</span>
                <strong>复制脚本</strong>
                <span>粘贴回脚本框继续编辑</span>
              </button>
              <button type="button" class="wx-export-card" :disabled="!hasMessages" @click="exportCsv">
                <span class="wx-export-emoji">📊</span>
                <strong>CSV 表格</strong>
                <span>带 BOM，Excel 不串列</span>
              </button>
            </div>
            <div class="wx-draft-actions">
              <a-button type="text" status="danger" @click="resetAll">重置全部内容</a-button>
            </div>
          </section>

          <div class="wx-note">
            <strong>使用边界：</strong>
            生成内容仅用于创作与演示，请勿伪造收支凭证、聊天证据或官方通知，也不要冒充他人身份。涉及真实姓名、头像与聊天内容时，请先取得当事人授权。
          </div>
        </template>
      </section>

      <aside class="wechat-preview-wrap">
        <div class="wx-preview-head">
          <span class="wx-preview-title">实时预览</span>
          <div class="wx-preview-head-right">
            <button type="button" class="wx-back-edit" @click="scrollToEditor">↑ 编辑</button>
            <span class="wx-live"><i />同步中</span>
          </div>
        </div>

        <WechatPreview
          ref="previewRef"
          :messages="messages"
          :other="other"
          :me="me"
          :appearance="appearance"
          :capture-mode="captureMode"
          @remove="removeMessage"
          @claim="toggleClaim"
        />

        <p class="wx-preview-tip">
          悬停消息可删除；红包与转账卡片可点击「领取 / 收款」切换状态。
        </p>
        <a-button
          type="primary"
          long
          :loading="exporting"
          :disabled="!hasMessages"
          class="wx-preview-export"
          @click="exportPng"
        >
          导出 PNG 长图
        </a-button>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.wechat-tool {
  padding-bottom: 28px;
}

/* ── 顶部 ───────────────────────────────────────────────── */
.wx-hero {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-end;
  justify-content: space-between;
  padding: 18px 20px;
  background:
    radial-gradient(ellipse 60% 140% at 100% 0%, rgb(139 92 246 / 12%), transparent 60%),
    linear-gradient(135deg, rgb(99 102 241 / 9%), rgb(139 92 246 / 4%));
  border: 1px solid rgb(99 102 241 / 12%);
  border-radius: 16px;
}

.wx-hero-copy {
  min-width: 0;
}

.wx-hero-eyebrow {
  margin: 0 0 6px;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--brand-600);
  text-transform: uppercase;
}

.wx-hero-title {
  margin: 0;
  font-size: 1.4375rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--text-primary);
}

.wx-hero-desc {
  max-width: 560px;
  margin: 6px 0 10px;
  font-size: 0.8125rem;
  line-height: 1.6;
  color: var(--text-secondary);
}

.wx-hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.wx-hero-tags span {
  padding: 2px 9px;
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--brand-700);
  background: rgb(255 255 255 / 70%);
  border: 1px solid rgb(99 102 241 / 14%);
  border-radius: 999px;
}

.wx-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.wx-jump-preview {
  display: none !important;
}

/* ── 布局 ───────────────────────────────────────────────── */
.wechat-layout {
  display: grid;
  gap: 20px;
  margin-top: 16px;
}

@media (min-width: 1024px) {
  .wechat-layout {
    grid-template-columns: minmax(0, 1fr) 392px;
    align-items: start;
  }

  .wechat-preview-wrap {
    position: sticky;
    top: calc(var(--header-height) + 12px);
  }
}

.wechat-editor {
  min-width: 0;
  scroll-margin-top: calc(var(--header-height) + 12px);
}

/* ── Tabs ───────────────────────────────────────────────── */
.wx-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
}

.wx-tab {
  display: inline-flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 34px;
  padding: 0 10px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 7px;
  transition:
    background 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease;
}

.wx-tab:hover {
  color: var(--text-primary);
}

.wx-tab.active {
  color: var(--brand-700);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
}

.wx-tab-icon {
  font-size: 0.875rem;
}

@media (max-width: 480px) {
  .wx-tab {
    gap: 3px;
    padding: 0 4px;
    font-size: 0.75rem;
  }

  .wx-tab-icon {
    display: none;
  }
}

/* ── 面板 ───────────────────────────────────────────────── */
.wx-panel {
  padding: 14px;
  margin-top: 12px;
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
}

.wx-panel-head {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 12px;
}

.wx-panel-head h2 {
  display: flex;
  gap: 6px;
  align-items: center;
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 650;
  letter-spacing: -0.01em;
  color: var(--text-primary);
}

.wx-panel-head p {
  margin: 3px 0 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--text-tertiary);
}

.wx-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  font-size: 0.6875rem;
  color: var(--text-secondary);
  background: var(--color-fill-2);
  border-radius: 10px;
}

/* ── 角色 ───────────────────────────────────────────────── */
.party-grid {
  display: grid;
  gap: 10px;
}

@media (min-width: 720px) {
  .party-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.party-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 12px;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
}

.party-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.party-avatar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 54px;
  overflow: hidden;
  font-size: 27px;
  line-height: 1;
  border-radius: 8px;
}

.party-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.party-actions {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  align-items: center;
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--brand-600);
  cursor: pointer;
  background: rgb(99 102 241 / 8%);
  border-radius: 6px;
}

.link-btn {
  padding: 0;
  font-size: 0.75rem;
  color: var(--text-tertiary);
  cursor: pointer;
  background: none;
  border: 0;
}

.link-btn:hover {
  color: var(--brand-600);
}

.party-hint {
  margin: 0;
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

/* ── 消息类型 ───────────────────────────────────────────── */
.wx-type-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 10px;
}

@media (max-width: 560px) {
  .wx-type-row {
    grid-template-columns: 1fr;
  }
}

.wx-type-hint {
  margin: 8px 0 10px;
}

.wx-draft-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 12px;
}

.wx-hint {
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

/* ── 消息列表 ───────────────────────────────────────────── */
.wx-msg-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.wx-msg-row {
  display: flex;
  gap: 7px;
  align-items: center;
  padding: 7px 9px;
  font-size: 0.8125rem;
  cursor: grab;
  background: var(--color-fill-1);
  border: 1px solid transparent;
  border-radius: 8px;
  transition:
    border-color 0.14s ease,
    background 0.14s ease;
}

.wx-msg-row:hover {
  background: var(--surface);
  border-color: var(--border-default);
}

.wx-msg-row.dragging {
  opacity: 0.45;
}

.wx-msg-row.editing {
  background: rgb(99 102 241 / 7%);
  border-color: var(--brand-500);
}

.wx-drag {
  flex: none;
  width: 10px;
  overflow: hidden;
  font-size: 0.625rem;
  color: var(--text-tertiary);
  letter-spacing: -0.1em;
  cursor: grab;
}

.wx-msg-no {
  flex: none;
  width: 18px;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  text-align: center;
}

.wx-msg-who {
  flex: none;
  width: 52px;
  overflow: hidden;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wx-msg-tag {
  flex: none;
  padding: 1px 7px;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: 999px;
}

.wx-msg-summary {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wx-msg-ops {
  display: flex;
  flex: none;
  gap: 2px;
}

.wx-msg-ops button {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 0.75rem;
  line-height: 1;
  color: var(--text-tertiary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
}

.wx-msg-ops button:hover {
  color: var(--brand-600);
  background: var(--color-fill-2);
}

.wx-msg-ops button:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.wx-msg-ops button.danger:hover {
  color: #ef4444;
  background: rgb(239 68 68 / 8%);
}

.wx-msg-editor {
  padding: 12px;
  background: var(--surface);
  border: 1px solid var(--brand-500);
  border-radius: 10px;
}

.wx-msg-editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
}

@media (max-width: 640px) {
  .wx-msg-row {
    gap: 4px;
    padding: 6px;
  }

  .wx-drag {
    width: 6px;
  }

  .wx-msg-no {
    width: 14px;
  }

  .wx-msg-who {
    width: 38px;
    font-size: 0.6875rem;
  }

  .wx-msg-tag {
    display: none;
  }

  .wx-msg-summary {
    min-width: 3em;
  }

  .wx-msg-ops {
    gap: 0;
  }

  .wx-msg-ops button {
    width: 22px;
    height: 22px;
  }
}

.wx-empty-list {
  padding: 22px 8px;
  margin: 0;
  font-size: 0.8125rem;
  color: var(--text-tertiary);
  text-align: center;
  border: 1px dashed var(--border-default);
  border-radius: 10px;
}

/* ── 外观表单 ───────────────────────────────────────────── */
.wx-form-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 640px) {
  .wx-form-grid {
    grid-template-columns: 1fr;
  }
}

.wx-form-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.wx-inline-control {
  display: flex;
  gap: 6px;
  align-items: center;
}

.wx-inline-control :deep(.arco-input-wrapper),
.wx-inline-control :deep(.arco-input-number) {
  flex: 1;
}

.wx-unit {
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

.wx-switch-row {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  padding-top: 12px;
  margin-top: 12px;
  border-top: 1px solid var(--border-subtle);
}

.wx-upload-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.wx-bg-thumb {
  width: 72px;
  height: 128px;
  margin-top: 10px;
  object-fit: cover;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
}

/* ── 批量与导出 ─────────────────────────────────────────── */
.wx-preset-grid {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

@media (max-width: 900px) {
  .wx-preset-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .wx-preset-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.wx-preset {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
  padding: 10px;
  text-align: left;
  cursor: pointer;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  transition:
    border-color 0.14s ease,
    background 0.14s ease;
}

.wx-preset:hover {
  background: var(--surface);
  border-color: var(--brand-500);
}

.wx-preset-emoji {
  font-size: 1.125rem;
  line-height: 1.2;
}

.wx-preset-title {
  font-size: 0.8125rem;
  font-weight: 650;
  color: var(--text-primary);
}

.wx-preset-desc {
  font-size: 0.6875rem;
  color: var(--text-tertiary);
}

.wx-batch-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
}

.wx-syntax {
  padding: 10px 12px;
  margin-top: 12px;
  font-size: 0.75rem;
  line-height: 1.7;
  color: var(--text-secondary);
  background: var(--color-fill-1);
  border-radius: 8px;
}

.wx-syntax p {
  margin: 0 0 4px;
}

.wx-syntax p:last-child {
  margin-bottom: 0;
}

.wx-syntax code {
  padding: 1px 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.6875rem;
  color: var(--brand-700);
  background: rgb(99 102 241 / 8%);
  border-radius: 4px;
}

.wx-stats {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

@media (max-width: 760px) {
  .wx-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.wx-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px;
  background: var(--color-fill-1);
  border-radius: 8px;
}

.wx-stat-value {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.wx-stat-label {
  font-size: 0.6875rem;
  color: var(--text-tertiary);
}

.wx-export-grid {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

@media (max-width: 760px) {
  .wx-export-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.wx-export-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
  padding: 12px;
  text-align: left;
  cursor: pointer;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  transition:
    border-color 0.14s ease,
    background 0.14s ease,
    transform 0.14s ease;
}

.wx-export-card:hover:not(:disabled) {
  background: var(--surface);
  border-color: var(--brand-500);
  transform: translateY(-1px);
}

.wx-export-card:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.wx-export-emoji {
  font-size: 1.125rem;
  line-height: 1.2;
}

.wx-export-card strong {
  font-size: 0.8125rem;
  color: var(--text-primary);
}

.wx-export-card span:last-child {
  font-size: 0.6875rem;
  line-height: 1.4;
  color: var(--text-tertiary);
}

.wx-note {
  padding: 12px 14px;
  margin-top: 12px;
  font-size: 0.75rem;
  line-height: 1.7;
  color: var(--text-secondary);
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 10px;
}

/* ── 预览列 ─────────────────────────────────────────────── */
.wechat-preview-wrap {
  min-width: 0;
  scroll-margin-top: calc(var(--header-height) + 12px);
}

.wx-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.wx-preview-head-right {
  display: flex;
  gap: 8px;
  align-items: center;
}

.wx-back-edit {
  display: none;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--brand-700);
  cursor: pointer;
  background: rgb(99 102 241 / 9%);
  border: 0;
  border-radius: 6px;
}

.wx-preview-title {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.wx-live {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #16a34a;
}

.wx-live i {
  width: 6px;
  height: 6px;
  background: #22c55e;
  border-radius: 50%;
  box-shadow: 0 0 0 3px rgb(34 197 94 / 15%);
}

.wx-preview-tip {
  margin: 10px 0;
  font-size: 0.6875rem;
  line-height: 1.6;
  color: var(--text-tertiary);
  text-align: center;
}

.wx-preview-export {
  margin-top: 2px;
}

/* 手机上预览列不要再吸顶 */
@media (max-width: 1023px) {
  .wechat-preview-wrap {
    padding-top: 4px;
  }

  .wx-jump-preview {
    display: inline-flex !important;
  }

  .wx-back-edit {
    display: inline-flex;
  }
}
</style>
