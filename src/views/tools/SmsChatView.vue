<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import { Message, Modal } from '@arco-design/web-vue'
import html2canvas from 'html2canvas'
import SmsPreview from '../../components/sms/SmsPreview.vue'
import {
  SMS_COLORS,
  SMS_TEMPLATES,
  createSmsMessage,
  getSmsTemplate,
  nowTimeLabel,
  smsSummary,
  smsTypeLabel,
  type SmsAppearance,
  type SmsContact,
  type SmsMessage,
} from '../../components/sms/types'

const previewRef = ref<InstanceType<typeof SmsPreview> | null>(null)
const captureMode = ref(false)
const exporting = ref(false)
const activeTab = ref<'chat' | 'look'>('chat')
const editingId = ref('')

const defaultTemplate = getSmsTemplate('verification') ?? SMS_TEMPLATES[0]

const contact = reactive<SmsContact>({
  name: defaultTemplate.contact.name || '码艺坊',
  phone: defaultTemplate.contact.phone || '10658086',
  avatar: '',
  color: SMS_COLORS[0],
})

const appearance = reactive<SmsAppearance>({
  style: 'android',
  time: '06:02',
  signal: 4,
  wifiBars: 3,
  battery: 76,
  network: '5G',
  speed: '0.00 KB/s',
})

const messages = ref<SmsMessage[]>(defaultTemplate.build())

const draft = reactive<SmsMessage>(
  createSmsMessage({
    side: 'other',
    type: 'text',
    content: '',
    showTime: false,
    timeText: nowTimeLabel(),
  }),
)

const contactInitial = computed(() => {
  const name = contact.name.trim()
  return name ? Array.from(name)[0] : '?'
})

const hasMessages = computed(() => messages.value.length > 0)

const styleLabel = computed(() =>
  appearance.style === 'android' ? '安卓卡片短信' : 'iPhone 短信',
)

function readImage(file: File, onOk: (url: string) => void) {
  if (!file.type.startsWith('image/')) {
    Message.warning('请选择图片文件')
    return
  }
  if (file.size > 4 * 1024 * 1024) {
    Message.warning('图片请小于 4MB')
    return
  }
  const reader = new FileReader()
  reader.onload = () => onOk(String(reader.result || ''))
  reader.readAsDataURL(file)
}

function onDraftImage(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  readImage(file, (url) => {
    draft.imageUrl = url
  })
  input.value = ''
}

function onAvatarFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  readImage(file, (url) => {
    contact.avatar = url
  })
  input.value = ''
}

function onEditImage(e: Event, m: SmsMessage) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  readImage(file, (url) => {
    m.imageUrl = url
  })
  input.value = ''
}

function onDraftTypeChange(value: unknown) {
  if (value === 'time' && !draft.content) draft.content = nowTimeLabel()
}

function resetDraft() {
  draft.content = ''
  draft.imageUrl = ''
  draft.actionText = ''
  draft.showTime = false
  draft.timeText = nowTimeLabel()
}

function appendMessage() {
  const content = draft.content.trim()
  if (draft.type !== 'image' && !content) {
    Message.warning(draft.type === 'time' ? '请填写时间文字' : '请输入短信内容')
    return
  }
  if (draft.type === 'image' && !draft.imageUrl) {
    Message.warning('请先选择图片')
    return
  }

  messages.value.push(
    createSmsMessage({
      side: draft.side,
      type: draft.type,
      content: draft.type === 'time' ? content || nowTimeLabel() : content,
      imageUrl: draft.type === 'image' ? draft.imageUrl : '',
      actionText: draft.type === 'text' ? draft.actionText.trim() : '',
      showTime: draft.showTime,
      timeText: draft.timeText || nowTimeLabel(),
    }),
  )

  resetDraft()
  editingId.value = ''
  Message.success('已加入短信')
}

function applyTemplate(id: string) {
  const template = getSmsTemplate(id)
  if (!template) return
  messages.value = template.build()
  if (template.contact.name) contact.name = template.contact.name
  if (template.contact.phone) contact.phone = template.contact.phone
  contact.avatar = ''
  editingId.value = ''
  activeTab.value = 'chat'
  Message.success(`已套用「${template.title}」模板`)
}

function startEdit(m: SmsMessage) {
  editingId.value = editingId.value === m.id ? '' : m.id
}

function removeMessage(id: string) {
  messages.value = messages.value.filter((m) => m.id !== id)
  if (editingId.value === id) editingId.value = ''
}

function moveMessage(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= messages.value.length) return
  const list = messages.value.slice()
  const [item] = list.splice(index, 1)
  list.splice(target, 0, item)
  messages.value = list
}

function clearMessages() {
  Modal.confirm({
    title: '清空所有短信？',
    content: '清空后可以重新添加，或套用模板恢复。',
    okText: '清空',
    cancelText: '取消',
    onOk: () => {
      messages.value = []
      editingId.value = ''
    },
  })
}

function resetAll() {
  Modal.confirm({
    title: '重置全部内容？',
    content: '联系人、外观、短信列表都会恢复为验证码模板。',
    okText: '重置',
    cancelText: '取消',
    onOk: () => {
      const tpl = getSmsTemplate('verification') ?? SMS_TEMPLATES[0]
      contact.name = tpl.contact.name || '码艺坊'
      contact.phone = tpl.contact.phone || '1069 1234 5678'
      contact.avatar = ''
      contact.color = SMS_COLORS[0]
      appearance.style = 'android'
      appearance.time = '06:02'
      appearance.signal = 4
      appearance.wifiBars = 3
      appearance.battery = 76
      appearance.network = '5G'
      appearance.speed = '0.00 KB/s'
      messages.value = tpl.build()
      resetDraft()
      editingId.value = ''
      activeTab.value = 'chat'
      Message.success('已重置')
    },
  })
}

function smsPlainText(): string {
  const lines: string[] = []
  for (const m of messages.value) {
    if (m.showTime && m.timeText) lines.push(`[${m.timeText}]`)
    if (m.type === 'time') {
      lines.push(m.content)
    } else if (m.type === 'image') {
      lines.push(`${m.side === 'me' ? '我' : '对方'}：[图片]`)
    } else {
      lines.push(`${m.side === 'me' ? '我' : '对方'}：${m.content}`)
    }
  }
  return lines.join('\n')
}

async function copyText() {
  if (!hasMessages.value) {
    Message.warning('还没有短信内容')
    return
  }
  try {
    await navigator.clipboard.writeText(smsPlainText())
    Message.success('短信文本已复制')
  } catch {
    Message.error('复制失败，请手动选择文本')
  }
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
  const el = (previewRef.value as { rootEl?: HTMLElement } | null)?.rootEl
  if (!el) return
  if (!hasMessages.value) {
    Message.warning('请先添加短信')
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
      backgroundColor: '#ffffff',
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
    a.download = `sms-${appearance.style}-${Date.now()}.png`
    a.click()
    Message.success('短信长图已导出')
  } catch {
    Message.error('导出失败，请重试或减少短信数量')
  } finally {
    captureMode.value = false
    exporting.value = false
  }
}
</script>

<template>
  <div class="tool-page sms-page">
    <section class="sms-hero">
      <div class="sms-hero-copy">
        <span class="sms-eyebrow">趣味生成</span>
        <h1>短信信息生成</h1>
        <p>
          模拟验证码、快递、银行、客服与亲友短信，支持安卓卡片短信 / iPhone 短信两种界面，
          一键导出 PNG 长图。
        </p>
        <div class="sms-hero-tags">
          <span>纯本地生成</span>
          <span>卡片 / 气泡</span>
          <span>PNG 长图</span>
        </div>
      </div>
      <div class="sms-hero-actions">
        <a-button @click="applyTemplate('verification')">
          <template #icon><icon-refresh /></template>
          验证码模板
        </a-button>
        <a-button type="primary" :loading="exporting" @click="exportPng">
          <template #icon><icon-download /></template>
          导出 PNG
        </a-button>
      </div>
    </section>

    <div class="sms-tabs">
      <button
        type="button"
        class="sms-tab"
        :class="{ active: activeTab === 'chat' }"
        @click="activeTab = 'chat'"
      >
        <icon-message /> 编辑对话
      </button>
      <button
        type="button"
        class="sms-tab"
        :class="{ active: activeTab === 'look' }"
        @click="activeTab = 'look'"
      >
        <icon-palette /> 外观与状态栏
      </button>
      <span class="sms-tabs-hint">{{ messages.length }} 条短信 · {{ styleLabel }}</span>
    </div>

    <div class="sms-layout">
      <div class="sms-editor">
        <template v-if="activeTab === 'chat'">
          <section class="sms-panel">
            <div class="sms-panel-head">
              <h2>联系人</h2>
              <span class="sms-hint">显示在短信页顶部</span>
            </div>

            <div class="sms-form-grid">
              <div class="sms-field">
                <span>联系人姓名</span>
                <a-input v-model="contact.name" :max-length="24" placeholder="例如：码艺坊" />
              </div>
              <div class="sms-field">
                <span>号码 / 短号</span>
                <a-input v-model="contact.phone" :max-length="30" placeholder="例如：1069 1234 5678" />
              </div>
            </div>

            <div class="sms-avatar-row">
              <div
                class="sms-avatar-preview"
                :style="{ background: contact.avatar ? '#f1f1f1' : contact.color }"
              >
                <img v-if="contact.avatar" :src="contact.avatar" alt="联系人头像" />
                <span v-else>{{ contactInitial }}</span>
              </div>
              <label class="sms-upload-btn">
                {{ contact.avatar ? '更换头像' : '上传头像' }}
                <input type="file" accept="image/*" hidden @change="onAvatarFile" />
              </label>
              <button
                v-if="contact.avatar"
                type="button"
                class="sms-link"
                @click="contact.avatar = ''"
              >
                移除
              </button>

              <div class="sms-color-list" aria-label="头像颜色">
                <button
                  v-for="color in SMS_COLORS"
                  :key="color"
                  type="button"
                  class="sms-color-dot"
                  :class="{ active: contact.color === color && !contact.avatar }"
                  :style="{ background: color }"
                  :aria-label="`使用颜色 ${color}`"
                  @click="contact.color = color; contact.avatar = ''"
                />
              </div>
            </div>
          </section>

          <section class="sms-panel">
            <div class="sms-panel-head">
              <h2>添加短信</h2>
              <span class="sms-hint">发件人 / 内容 / 时间</span>
            </div>

            <div class="sms-form-grid">
              <div class="sms-field">
                <span>发件人</span>
                <a-radio-group v-model="draft.side" type="button" size="small">
                  <a-radio value="other">对方</a-radio>
                  <a-radio value="me">我</a-radio>
                </a-radio-group>
              </div>
              <div class="sms-field">
                <span>类型</span>
                <a-select v-model="draft.type" size="small" @change="onDraftTypeChange">
                  <a-option value="text">文字短信</a-option>
                  <a-option value="image">图片短信</a-option>
                  <a-option value="time">时间分隔</a-option>
                </a-select>
              </div>
            </div>

            <div class="sms-draft-body">
              <a-textarea
                v-if="draft.type !== 'image'"
                v-model="draft.content"
                :placeholder="draft.type === 'time' ? '例如：今天 14:32' : '输入短信内容，支持换行……'"
                :auto-size="{ minRows: 2, maxRows: 5 }"
                allow-clear
              />
              <div v-else class="sms-upload-row">
                <label class="sms-upload-btn">
                  {{ draft.imageUrl ? '更换图片' : '选择图片' }}
                  <input type="file" accept="image/*" hidden @change="onDraftImage" />
                </label>
                <button
                  v-if="draft.imageUrl"
                  type="button"
                  class="sms-link"
                  @click="draft.imageUrl = ''"
                >
                  移除
                </button>
                <img v-if="draft.imageUrl" :src="draft.imageUrl" class="sms-thumb" alt="短信图片预览" />
              </div>
            </div>

            <div class="sms-time-row">
              <a-checkbox v-model="draft.showTime">显示时间分隔</a-checkbox>
              <template v-if="draft.showTime">
                <a-input
                  v-model="draft.timeText"
                  size="small"
                  class="sms-time-input"
                  placeholder="今天 14:32"
                />
                <a-button size="mini" @click="draft.timeText = nowTimeLabel()">现在</a-button>
              </template>
            </div>

            <div v-if="draft.type === 'text'" class="sms-action-field">
              <div class="sms-field">
                <span>卡片按钮（可选，仅安卓卡片显示）</span>
                <a-input
                  v-model="draft.actionText"
                  :max-length="12"
                  placeholder="例如：相关资讯；留空不显示"
                />
              </div>
            </div>

            <div class="sms-form-actions">
              <a-button type="primary" @click="appendMessage">加入短信</a-button>
              <a-button @click="resetDraft">清空输入</a-button>
              <span class="sms-hint">也可以直接套用下方模板</span>
            </div>
          </section>

          <section class="sms-panel">
            <div class="sms-panel-head">
              <h2>快捷模板</h2>
              <span class="sms-hint">点击后替换当前对话</span>
            </div>
            <div class="sms-template-grid">
              <button
                v-for="tpl in SMS_TEMPLATES"
                :key="tpl.id"
                type="button"
                class="sms-template-card"
                @click="applyTemplate(tpl.id)"
              >
                <span class="sms-template-emoji">{{ tpl.emoji }}</span>
                <span class="sms-template-copy">
                  <b>{{ tpl.title }}</b>
                  <small>{{ tpl.desc }}</small>
                </span>
              </button>
            </div>
          </section>

          <section class="sms-panel">
            <div class="sms-panel-head">
              <h2>短信列表</h2>
              <span class="sms-hint">{{ messages.length }} 条 · 可编辑 / 排序 / 删除</span>
            </div>

            <div v-if="messages.length" class="sms-msg-list">
              <div v-for="(m, index) in messages" :key="m.id" class="sms-msg-row">
                <div class="sms-msg-main">
                  <div class="sms-msg-tags">
                    <span class="sms-msg-tag" :class="m.side">{{ m.side === 'me' ? '我' : '对方' }}</span>
                    <span class="sms-msg-tag type">{{ smsTypeLabel(m.type) }}</span>
                  </div>
                  <span class="sms-msg-text">{{ smsSummary(m) }}</span>
                  <div class="sms-msg-actions">
                    <a-button
                      size="mini"
                      type="text"
                      title="上移"
                      :disabled="index === 0"
                      @click="moveMessage(index, -1)"
                    >
                      <icon-up />
                    </a-button>
                    <a-button
                      size="mini"
                      type="text"
                      title="下移"
                      :disabled="index === messages.length - 1"
                      @click="moveMessage(index, 1)"
                    >
                      <icon-down />
                    </a-button>
                    <a-button size="mini" type="text" title="编辑" @click="startEdit(m)">
                      <icon-edit />
                    </a-button>
                    <a-button
                      size="mini"
                      type="text"
                      status="danger"
                      title="删除"
                      @click="removeMessage(m.id)"
                    >
                      <icon-delete />
                    </a-button>
                  </div>
                </div>

                <div v-if="editingId === m.id" class="sms-edit-box">
                  <div v-if="m.type === 'text'" class="sms-edit-side">
                    <a-radio-group v-model="m.side" type="button" size="mini">
                      <a-radio value="other">对方</a-radio>
                      <a-radio value="me">我</a-radio>
                    </a-radio-group>
                  </div>
                  <a-textarea
                    v-if="m.type !== 'image'"
                    v-model="m.content"
                    :auto-size="{ minRows: 2, maxRows: 4 }"
                    placeholder="编辑短信内容"
                  />
                  <div v-else class="sms-upload-row">
                    <img v-if="m.imageUrl" :src="m.imageUrl" class="sms-thumb" alt="短信图片" />
                    <label class="sms-upload-btn">
                      更换图片
                      <input type="file" accept="image/*" hidden @change="onEditImage($event, m)" />
                    </label>
                  </div>
                  <a-input
                    v-if="m.type === 'text' && appearance.style === 'android'"
                    v-model="m.actionText"
                    size="small"
                    :max-length="12"
                    placeholder="卡片按钮（可选）"
                  />
                  <div class="sms-edit-actions">
                    <a-button size="mini" type="primary" @click="editingId = ''">完成</a-button>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="sms-list-empty">
              <p>还没有短信，添加一条或套用模板开始。</p>
              <a-button size="small" @click="applyTemplate('verification')">套用验证码模板</a-button>
            </div>

            <div v-if="messages.length" class="sms-list-foot">
              <a-button size="small" status="danger" @click="clearMessages">清空全部短信</a-button>
            </div>
          </section>
        </template>

        <template v-else>
          <section class="sms-panel">
            <div class="sms-panel-head">
              <h2>界面风格</h2>
              <span class="sms-hint">切换后卡片 / 气泡、状态栏与输入栏同步变化</span>
            </div>

            <div class="sms-style-grid">
              <button
                type="button"
                class="sms-style-card"
                :class="{ active: appearance.style === 'android' }"
                @click="appearance.style = 'android'"
              >
                <span class="sms-style-phone android card" aria-hidden="true">
                  <i class="in" /><i class="out" />
                </span>
                <span class="sms-style-copy">
                  <b>安卓卡片</b>
                  <small>白色卡片 · 文字发送 · 单卡</small>
                </span>
              </button>
              <button
                type="button"
                class="sms-style-card"
                :class="{ active: appearance.style === 'ios' }"
                @click="appearance.style = 'ios'"
              >
                <span class="sms-style-phone ios" aria-hidden="true">
                  <i class="in" /><i class="out" />
                </span>
                <span class="sms-style-copy">
                  <b>iPhone 短信</b>
                  <small>绿色气泡 · 圆角输入栏</small>
                </span>
              </button>
            </div>
          </section>

          <section class="sms-panel">
            <div class="sms-panel-head">
              <h2>状态栏</h2>
              <span class="sms-hint">模拟手机顶部状态</span>
            </div>

            <div class="sms-form-grid">
              <div class="sms-field">
                <span>显示时间</span>
                <a-input v-model="appearance.time" :max-length="8" placeholder="14:32" />
              </div>
              <div class="sms-field">
                <span>网络</span>
                <a-select v-model="appearance.network" size="small">
                  <a-option value="5G">5G</a-option>
                  <a-option value="4G">4G</a-option>
                  <a-option value="WiFi">WiFi</a-option>
                </a-select>
              </div>
              <div class="sms-field">
                <span>信号格数</span>
                <a-input-number v-model="appearance.signal" :min="1" :max="4" size="small" />
              </div>
              <div class="sms-field">
                <span>WiFi 格数</span>
                <a-input-number v-model="appearance.wifiBars" :min="0" :max="3" size="small" />
              </div>
              <div class="sms-field">
                <span>电量</span>
                <a-input-number v-model="appearance.battery" :min="1" :max="100" size="small" />
              </div>
              <div class="sms-field">
                <span>网速</span>
                <a-input v-model="appearance.speed" :max-length="16" placeholder="0.00 KB/s" />
              </div>
            </div>
          </section>

          <section class="sms-panel">
            <div class="sms-panel-head">
              <h2>导出与重置</h2>
              <span class="sms-hint">导出前请检查预览</span>
            </div>
            <div class="sms-export-actions">
              <a-button type="primary" :loading="exporting" @click="exportPng">
                <template #icon><icon-download /></template>
                导出 PNG 长图
              </a-button>
              <a-button @click="copyText">
                <template #icon><icon-copy /></template>
                复制短信文本
              </a-button>
              <a-button status="danger" @click="resetAll">
                <template #icon><icon-refresh /></template>
                重置全部
              </a-button>
            </div>
            <p class="sms-note">
              所有内容只在当前浏览器中生成，不会上传服务器。导出的图片适合做演示、原型或聊天素材。
            </p>
          </section>
        </template>
      </div>

      <aside class="sms-preview-col">
        <div class="sms-preview-head">
          <span>实时预览</span>
          <span class="sms-preview-badge">{{ styleLabel }}</span>
        </div>
        <SmsPreview
          ref="previewRef"
          :messages="messages"
          :contact="contact"
          :appearance="appearance"
          :capture-mode="captureMode"
        />
        <p class="sms-preview-tip">预览会随短信、联系人、风格实时更新；导出会生成完整长图。</p>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.sms-page {
  padding-bottom: 8px;
}

/* ── Hero ───────────────────────────────────── */
.sms-hero {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 22px 24px;
  margin-bottom: 14px;
  background:
    radial-gradient(circle at 0% 0%, rgb(99 102 241 / 8%), transparent 42%),
    var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
}

.sms-hero-copy {
  min-width: 0;
  flex: 1 1 420px;
}

.sms-eyebrow {
  display: inline-flex;
  padding: 3px 9px;
  margin-bottom: 8px;
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--brand-600);
  background: var(--brand-gradient-subtle);
  border-radius: 999px;
}

.sms-hero h1 {
  margin: 0 0 6px;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.sms-hero p {
  max-width: 52em;
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--text-secondary);
}

.sms-hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.sms-hero-tags span {
  padding: 2px 8px;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  background: var(--color-fill-2);
  border-radius: 999px;
}

.sms-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

/* ── Tabs ───────────────────────────────────── */
.sms-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
}

.sms-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  transition:
    color var(--duration-fast) ease,
    background var(--duration-fast) ease,
    border-color var(--duration-fast) ease;
}

.sms-tab:hover {
  color: var(--text-primary);
  border-color: rgb(99 102 241 / 24%);
}

.sms-tab.active {
  font-weight: 600;
  color: var(--brand-600);
  background: var(--brand-gradient-subtle);
  border-color: rgb(99 102 241 / 26%);
}

.sms-tabs-hint {
  margin-left: auto;
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

/* ── Layout ─────────────────────────────────── */
.sms-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

@media (min-width: 1024px) {
  .sms-layout {
    grid-template-columns: minmax(0, 1fr) 392px;
    gap: 24px;
  }

  .sms-preview-col {
    position: sticky;
    top: calc(var(--header-height) + 20px);
  }
}

/* ── Panels ─────────────────────────────────── */
.sms-panel {
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: 0 1px 2px rgb(15 23 42 / 3%);
}

.sms-panel + .sms-panel {
  margin-top: 12px;
}

.sms-panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.sms-panel-head h2 {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--text-primary);
}

.sms-hint {
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

.sms-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.sms-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.sms-avatar-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
  margin-top: 12px;
}

.sms-avatar-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  overflow: hidden;
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  border-radius: 50%;
}

.sms-avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sms-upload-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  cursor: pointer;
  background: var(--color-fill-2);
  border: 1px solid var(--border-subtle);
  border-radius: 7px;
  transition:
    color var(--duration-fast) ease,
    border-color var(--duration-fast) ease;
}

.sms-upload-btn:hover {
  color: var(--brand-600);
  border-color: rgb(99 102 241 / 28%);
}

.sms-link {
  padding: 0;
  font-size: 0.75rem;
  color: var(--brand-600);
  cursor: pointer;
  background: transparent;
  border: 0;
}

.sms-color-list {
  display: flex;
  gap: 5px;
  align-items: center;
  margin-left: auto;
}

.sms-color-dot {
  width: 18px;
  height: 18px;
  padding: 0;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: 50%;
  transition:
    transform var(--duration-fast) ease,
    border-color var(--duration-fast) ease;
}

.sms-color-dot:hover {
  transform: scale(1.08);
}

.sms-color-dot.active {
  border-color: var(--text-primary);
}

.sms-draft-body {
  margin-top: 10px;
}

.sms-upload-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
}

.sms-thumb {
  width: 72px;
  height: 72px;
  object-fit: cover;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
}

.sms-time-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.sms-time-input {
  width: 170px;
}

.sms-action-field {
  margin-top: 10px;
}

.sms-form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 12px;
}

/* ── Templates ──────────────────────────────── */
.sms-template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(155px, 1fr));
  gap: 8px;
}

.sms-template-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  text-align: left;
  cursor: pointer;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  transition:
    background var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    transform var(--duration-fast) ease;
}

.sms-template-card:hover {
  background: var(--brand-gradient-subtle);
  border-color: rgb(99 102 241 / 24%);
  transform: translateY(-1px);
}

.sms-template-emoji {
  flex: none;
  font-size: 18px;
  line-height: 1;
}

.sms-template-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.sms-template-copy b {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-primary);
}

.sms-template-copy small {
  overflow: hidden;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── Message list ───────────────────────────── */
.sms-msg-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sms-msg-row {
  padding: 8px 10px;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
}

.sms-msg-main {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.sms-msg-tags {
  display: flex;
  flex: none;
  gap: 4px;
}

.sms-msg-tag {
  padding: 1px 5px;
  font-size: 0.6875rem;
  color: var(--brand-600);
  background: rgb(99 102 241 / 9%);
  border-radius: 4px;
}

.sms-msg-tag.me {
  color: #15803d;
  background: rgb(34 197 94 / 12%);
}

.sms-msg-tag.type {
  color: var(--text-tertiary);
  background: var(--color-fill-2);
}

.sms-msg-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sms-msg-actions {
  display: flex;
  flex: none;
  gap: 1px;
  align-items: center;
}

.sms-edit-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 8px;
  margin-top: 8px;
  border-top: 1px dashed var(--border-subtle);
}

.sms-edit-side {
  display: flex;
}

.sms-edit-actions {
  display: flex;
  justify-content: flex-end;
}

.sms-list-foot {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.sms-list-empty {
  padding: 18px 10px;
  font-size: 0.8125rem;
  color: var(--text-tertiary);
  text-align: center;
  background: var(--color-fill-1);
  border: 1px dashed var(--border-default);
  border-radius: 9px;
}

.sms-list-empty p {
  margin: 0 0 8px;
}

/* ── Appearance ─────────────────────────────── */
.sms-style-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.sms-style-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px;
  text-align: left;
  cursor: pointer;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  transition:
    border-color var(--duration-fast) ease,
    background var(--duration-fast) ease;
}

.sms-style-card:hover {
  border-color: rgb(99 102 241 / 25%);
}

.sms-style-card.active {
  background: var(--brand-gradient-subtle);
  border-color: rgb(99 102 241 / 35%);
}

.sms-style-phone {
  display: flex;
  flex: none;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  width: 38px;
  height: 50px;
  padding: 6px;
  background: #f7f7f7;
  border: 1.5px solid #d1d5db;
  border-radius: 7px;
}

.sms-style-phone i {
  display: block;
  height: 8px;
  border-radius: 5px;
}

.sms-style-phone .in {
  width: 70%;
  background: #e0e0e0;
}

.sms-style-phone .out {
  width: 64%;
  align-self: flex-end;
}

.sms-style-phone.ios .out {
  background: #34c759;
}

.sms-style-phone.android .out {
  background: #1a73e8;
}

.sms-style-phone.card {
  justify-content: flex-start;
  gap: 3px;
  padding: 5px;
  background: #f2f2f2;
}

.sms-style-phone.card .in {
  width: 100%;
  height: 10px;
  background: #fff;
  border-radius: 3px;
}

.sms-style-phone.card .out {
  width: 100%;
  height: 8px;
  align-self: stretch;
  background: #e8f1ff;
  border-radius: 3px;
}

.sms-style-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.sms-style-copy b {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-primary);
}

.sms-style-copy small {
  font-size: 0.6875rem;
  color: var(--text-tertiary);
}

.sms-export-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sms-note {
  margin: 12px 0 0;
  font-size: 0.75rem;
  line-height: 1.6;
  color: var(--text-tertiary);
}

/* ── Preview ────────────────────────────────── */
.sms-preview-col {
  min-width: 0;
  padding: 12px;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
}

.sms-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.sms-preview-badge {
  padding: 2px 8px;
  font-size: 0.6875rem;
  font-weight: 500;
  color: var(--brand-600);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: 999px;
}

.sms-preview-tip {
  margin: 10px 2px 0;
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--text-tertiary);
  text-align: center;
}

/* ── Responsive ─────────────────────────────── */
@media (max-width: 1023px) {
  .sms-preview-col {
    max-width: 430px;
    width: 100%;
    margin: 0 auto;
  }
}

@media (max-width: 640px) {
  .sms-hero {
    padding: 18px;
  }

  .sms-hero h1 {
    font-size: 1.25rem;
  }

  .sms-form-grid {
    grid-template-columns: 1fr;
  }

  .sms-style-grid {
    grid-template-columns: 1fr;
  }

  .sms-color-list {
    margin-left: 0;
  }

  .sms-msg-main {
    flex-wrap: wrap;
  }

  .sms-msg-text {
    flex-basis: 100%;
    order: 3;
    white-space: normal;
  }

  .sms-msg-actions {
    margin-left: auto;
  }

  .sms-tabs-hint {
    width: 100%;
    margin-left: 0;
  }
}
</style>
