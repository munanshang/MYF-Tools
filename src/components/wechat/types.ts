/* ──────────────────────────────────────────────────────────
 * 微信对话生成器 · 数据模型与工具函数
 * 纯前端本地生成，所有内容只留在浏览器内存中。
 * ────────────────────────────────────────────────────────── */

export type Side = 'me' | 'other'

export type MsgType =
  | 'text'
  | 'image'
  | 'sticker'
  | 'voice'
  | 'file'
  | 'call'
  | 'redpacket'
  | 'transfer'
  | 'time'
  | 'system'
  | 'recall'
  | 'friend'

export type CallType = 'voice' | 'video'
export type CallStatus = 'completed' | 'missed' | 'canceled' | 'busy'

export type PhoneModel =
  | 'default'
  | 'iphone15'
  | 'iphone14'
  | 'iphone8'
  | 'android'
  | 'xiaomi'
  | 'huawei'

export type NetworkType = 'wifi' | '5G' | '4G' | '3G'

export interface Quote {
  /** 被引用消息 id（用于编辑时回显） */
  id?: string
  name: string
  text: string
}

export interface ChatMessage {
  id: string
  side: Side
  type: MsgType
  /** 文字 / 系统提示 / 撤回 / 时间文案 */
  content: string
  imageUrl: string
  /** 表情包：emoji 字符或图片 dataURL */
  sticker: string
  voiceSeconds: number
  /** 语音转文字 */
  voiceText: string
  voiceRead: boolean
  fileName: string
  fileSize: number
  /** 文件是否已下载：未下载时显示微信 8.0.78 的虚线新图标 */
  fileDownloaded: boolean
  callType: CallType
  callStatus: CallStatus
  callSeconds: number
  amount: number
  remark: string
  /** 红包已领取 / 转账已收款 */
  claimed: boolean
  showTime: boolean
  timeText: string
  quote: Quote | null
}

export interface Party {
  name: string
  /** 自定义头像 dataURL，空则使用 emoji + 颜色 */
  avatar: string
  emoji: string
  color: string
}

export interface Appearance {
  model: PhoneModel
  showStatusBar: boolean
  time: string
  signal: number
  network: NetworkType
  wifiBars: number
  /** 非 WiFi 网络时是否同时显示 WiFi 图标（安卓常见） */
  showWifi: boolean
  battery: number
  charging: boolean
  earpiece: boolean
  voiceMode: boolean
  night: boolean
  /** 导航栏左侧未读角标（微信安卓版聊天页） */
  unread: number
  /** 安卓状态栏网速，例如 24.5 KB/s；留空则不显示 */
  speed: string
  title: string
  bgImage: string
}

export interface FileKind {
  key: string
  label: string
  color: string
}

export interface QuoteOption {
  id: string
  name: string
  text: string
  label: string
}

/* ── 常量 ─────────────────────────────────────────────────── */

export const MSG_TYPES: ReadonlyArray<{
  value: MsgType
  label: string
  icon: string
  hint: string
}> = [
  { value: 'text', label: '文字', icon: '💬', hint: '纯文字，可插入小表情' },
  { value: 'image', label: '图片', icon: '🖼️', hint: '上传本地图片' },
  { value: 'sticker', label: '表情包', icon: '😀', hint: '选表情或上传表情图' },
  { value: 'voice', label: '语音', icon: '🎤', hint: '1–60 秒，可转文字' },
  { value: 'file', label: '文件', icon: '📁', hint: '白底卡片 + 类型图标' },
  { value: 'call', label: '通话', icon: '📞', hint: '居中灰色通话记录' },
  { value: 'redpacket', label: '红包', icon: '🧧', hint: '微信红包卡片' },
  { value: 'transfer', label: '转账', icon: '💰', hint: '转账 / 已收款' },
  { value: 'time', label: '时间', icon: '🕘', hint: '居中时间分隔' },
  { value: 'system', label: '系统', icon: 'ℹ️', hint: '居中系统提示' },
  { value: 'recall', label: '撤回', icon: '↩️', hint: '撤回提示' },
  { value: 'friend', label: '好友', icon: '🤝', hint: '好友验证提示' },
]

export const DEFAULT_STICKERS: ReadonlyArray<{ name: string; emoji: string }> = [
  { name: '开心', emoji: '😄' },
  { name: '笑哭', emoji: '😂' },
  { name: '偷笑', emoji: '🤭' },
  { name: '可爱', emoji: '🥰' },
  { name: '酷', emoji: '😎' },
  { name: '疑问', emoji: '🤔' },
  { name: '无语', emoji: '😑' },
  { name: '大哭', emoji: '😭' },
  { name: '生气', emoji: '😤' },
  { name: '狗头', emoji: '🐶' },
  { name: '猫猫', emoji: '🐱' },
  { name: '点赞', emoji: '👍' },
  { name: '抱拳', emoji: '🙏' },
  { name: '庆祝', emoji: '🎉' },
  { name: '玫瑰', emoji: '🌹' },
  { name: '爱心', emoji: '❤️' },
  { name: '咖啡', emoji: '☕' },
  { name: '吃瓜', emoji: '🍉' },
]

export const STICKER_ALIASES: Record<string, string> = {
  旺柴: '🐶',
  狗头: '🐶',
  微笑: '🙂',
  笑哭: '😂',
  呲牙: '😁',
  捂脸: '🤦',
  偷笑: '🤭',
  可爱: '🥰',
  酷: '😎',
  疑问: '🤔',
  无语: '😑',
  大哭: '😭',
  生气: '😤',
  点赞: '👍',
  抱拳: '🙏',
  庆祝: '🎉',
  玫瑰: '🌹',
  爱心: '❤️',
  咖啡: '☕',
  吃瓜: '🍉',
  猫猫: '🐱',
}

export const DEFAULT_OTHER_COLOR = '#f97316'
export const DEFAULT_ME_COLOR = '#6366f1'

/** 微信默认灰底人像头像（内联 SVG，导出长图可离线渲染） */
export const DEFAULT_AVATAR =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
      <rect width="80" height="80" fill="#e4e7ec"/>
      <circle cx="40" cy="30.5" r="14.5" fill="#fff" opacity=".95"/>
      <path d="M40 48.5c-14 0-24 8-25.5 19.5h51C64 56.5 54 48.5 40 48.5z" fill="#fff" opacity=".95"/>
    </svg>`,
  )

/* ── 基础工具 ─────────────────────────────────────────────── */

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function pad2(n: number): string {
  return String(Math.trunc(Math.abs(n))).padStart(2, '0')
}

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/** 与微信一致的聊天时间分隔：`周三 23:11` */
export function nowTimeLabel(date = new Date()): string {
  return `${WEEK_LABELS[date.getDay()]} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/** 状态栏时间：`12:02` */
export function currentClock(date = new Date()): string {
  return `${date.getHours()}:${pad2(date.getMinutes())}`
}

export function createMessage(partial: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: newId(),
    side: 'me',
    type: 'text',
    content: '',
    imageUrl: '',
    sticker: '',
    voiceSeconds: 5,
    voiceText: '',
    voiceRead: true,
    fileName: '',
    fileSize: 0,
    fileDownloaded: false,
    callType: 'voice',
    callStatus: 'completed',
    callSeconds: 32,
    amount: 100,
    remark: '',
    claimed: false,
    showTime: false,
    timeText: nowTimeLabel(),
    quote: null,
    ...partial,
  }
}

/** 语音条宽度：微信里秒数越长，气泡越长 */
export function voiceBubbleWidth(seconds: number): number {
  const s = Math.max(1, Math.min(60, Math.round(Number(seconds) || 1)))
  return Math.round(78 + 158 * Math.pow(s / 60, 0.65))
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${pad2(m)}:${pad2(s)}`
}

export function buildCallText(type: CallType, status: CallStatus, seconds: number): string {
  if (status === 'missed') return '未接听'
  if (status === 'canceled') return '已取消'
  if (status === 'busy') return '对方忙线'
  return type === 'video'
    ? `视频通话 ${formatDuration(seconds)}`
    : `通话时长 ${formatDuration(seconds)}`
}

export function formatMoney(amount: number): string {
  const n = Number(amount)
  return (Number.isFinite(n) ? n : 0).toFixed(2)
}

export function formatFileSize(bytes: number): string {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return ''
  if (n < 1024) return `${Math.round(n)}B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(/\.0$/, '')}KB`
  if (n < 1024 * 1024 * 1024) {
    return `${(n / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')}MB`
  }
  return `${(n / (1024 * 1024 * 1024)).toFixed(2).replace(/\.00$/, '')}GB`
}

/** `2.5MB` / `800KB` -> 字节数；无法识别返回 0 */
export function parseFileSize(raw: string): number {
  const m = String(raw || '')
    .trim()
    .match(/^([\d.]+)\s*(b|kb|mb|gb)$/i)
  if (!m) return 0
  const n = Number.parseFloat(m[1])
  if (!Number.isFinite(n) || n < 0) return 0
  const unit = m[2].toLowerCase()
  if (unit === 'kb') return Math.round(n * 1024)
  if (unit === 'mb') return Math.round(n * 1024 * 1024)
  if (unit === 'gb') return Math.round(n * 1024 * 1024 * 1024)
  return Math.round(n)
}

export function fileKind(name: string): FileKind {
  const ext = String(name || '')
    .toLowerCase()
    .split('.')
    .pop() || ''
  if (ext === 'pdf') return { key: 'pdf', label: 'PDF', color: '#d9534f' }
  if (ext === 'doc' || ext === 'docx') return { key: 'doc', label: 'W', color: '#4a89f3' }
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') {
    return { key: 'xls', label: 'X', color: '#39a05a' }
  }
  if (ext === 'ppt' || ext === 'pptx') return { key: 'ppt', label: 'P', color: '#ef8f36' }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return { key: 'zip', label: 'ZIP', color: '#d9a92b' }
  }
  if (['mp3', 'm4a', 'wav', 'aac', 'amr', 'flac'].includes(ext)) {
    return { key: 'audio', label: 'MP3', color: '#8a6fd6' }
  }
  if (['mp4', 'mov', 'avi', 'mkv', 'rmvb', 'flv'].includes(ext)) {
    return { key: 'video', label: 'MP4', color: '#3f8fd4' }
  }
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext)) {
    return { key: 'image', label: 'IMG', color: '#4fae9e' }
  }
  if (['txt', 'md', 'log', 'json'].includes(ext)) {
    return { key: 'txt', label: 'TXT', color: '#8b909a' }
  }
  return { key: 'file', label: 'FILE', color: '#8b909a' }
}

export function isQuotable(msg: ChatMessage): boolean {
  return ['text', 'voice', 'image', 'sticker', 'file', 'redpacket', 'transfer'].includes(msg.type)
}

export function quoteSummary(msg: ChatMessage): string {
  switch (msg.type) {
    case 'text':
      return msg.content.trim().slice(0, 80)
    case 'image':
      return '[图片]'
    case 'sticker':
      return '[表情]'
    case 'voice':
      return `[语音] ${Math.max(1, msg.voiceSeconds)}″`
    case 'file':
      return `[文件] ${msg.fileName || '未命名文件'}`
    case 'redpacket':
      return `[微信红包] ${msg.remark || '恭喜发财，大吉大利'}`
    case 'transfer':
      return `[转账] ¥${formatMoney(msg.amount)}`
    default:
      return ''
  }
}

export function typeLabel(type: MsgType): string {
  return MSG_TYPES.find((t) => t.value === type)?.label || type
}

export function messageSummary(msg: ChatMessage): string {
  switch (msg.type) {
    case 'text':
      return msg.content.replace(/\n/g, ' ').slice(0, 60)
    case 'image':
      return msg.imageUrl ? '[图片]' : '[图片 · 未选择]'
    case 'sticker':
      return isStickerImage(msg.sticker) ? '[表情图片]' : `[表情] ${msg.sticker || ''}`
    case 'voice':
      return `语音 ${Math.max(1, msg.voiceSeconds)}″${msg.voiceText ? ` · ${msg.voiceText}` : ''}`
    case 'file':
      return `${msg.fileName || '未命名文件'}${msg.fileSize ? ` · ${formatFileSize(msg.fileSize)}` : ''}${
        msg.fileDownloaded ? '' : ' · 未下载'
      }`
    case 'call': {
      return buildCallText(msg.callType, msg.callStatus, msg.callSeconds)
    }
    case 'redpacket':
      return `红包 ¥${formatMoney(msg.amount)} · ${msg.remark || '恭喜发财'}`
    case 'transfer':
      return `转账 ¥${formatMoney(msg.amount)} · ${msg.claimed ? '已收款' : '待收款'}`
    case 'time':
      return msg.content || '时间'
    default:
      return msg.content.replace(/\n/g, ' ')
  }
}

export function isStickerImage(value: string): boolean {
  return /^data:image\//i.test(value) || /^https?:\/\//i.test(value)
}

/** 归一化时间标签：2026-10-27 12:00 -> 2026年10月27日 12:00 */
export function normalizeTime(raw: string): string {
  const s = String(raw || '').trim()
  if (!s) return ''
  const m = s.match(/^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})日?\s*(\d{1,2})[:：](\d{2})$/)
  if (m) {
    return `${m[1]}年${Number(m[2])}月${Number(m[3])}日 ${pad2(Number(m[4]))}:${m[5]}`
  }
  const d = s.match(/^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})日?$/)
  if (d) return `${d[1]}年${Number(d[2])}月${Number(d[3])}日`
  return s
}

/** 删掉消息里没有展示意义的空字段，避免脚本导出出现多余空格 */
export function hasRenderableContent(msg: ChatMessage): boolean {
  switch (msg.type) {
    case 'image':
      return !!msg.imageUrl
    case 'sticker':
      return !!msg.sticker
    case 'voice':
      return true
    case 'file':
      return !!msg.fileName
    case 'call':
      return true
    case 'redpacket':
    case 'transfer':
      return true
    case 'time':
      return !!msg.content
    default:
      return !!msg.content.trim()
  }
}
