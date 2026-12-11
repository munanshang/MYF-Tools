/* ──────────────────────────────────────────────────────────
 * 短信信息生成 · 数据模型、模板与工具函数
 * 纯前端本地生成，内容只留在浏览器内存中。
 * ────────────────────────────────────────────────────────── */

export type SmsSide = 'me' | 'other'
export type SmsType = 'text' | 'image' | 'time'
export type SmsStyle = 'ios' | 'android'
export type SmsNetwork = '5G' | '4G' | 'WiFi'

export interface SmsMessage {
  id: string
  side: SmsSide
  type: SmsType
  content: string
  imageUrl: string
  actionText: string
  showTime: boolean
  timeText: string
}

export interface SmsContact {
  name: string
  phone: string
  avatar: string
  color: string
}

export interface SmsAppearance {
  style: SmsStyle
  time: string
  signal: number
  wifiBars: number
  battery: number
  network: SmsNetwork
  speed: string
}

export interface SmsTemplate {
  id: string
  title: string
  desc: string
  emoji: string
  contact: Partial<SmsContact>
  build: () => SmsMessage[]
}

export const SMS_COLORS = ['#6366f1', '#ec4899', '#f97316', '#22c55e', '#0ea5e9', '#8b5cf6']

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function pad2(n: number): string {
  return String(Math.trunc(Math.abs(n))).padStart(2, '0')
}

export function currentClock(date = new Date()): string {
  return `${date.getHours()}:${pad2(date.getMinutes())}`
}

/** 短信里的时间分隔：今天 / 昨天 / 星期几 */
export function nowTimeLabel(date = new Date()): string {
  return `今天 ${currentClock(date)}`
}

export function createSmsMessage(partial: Partial<SmsMessage> = {}): SmsMessage {
  return {
    id: newId(),
    side: 'other',
    type: 'text',
    content: '',
    imageUrl: '',
    actionText: '',
    showTime: false,
    timeText: nowTimeLabel(),
    ...partial,
  }
}

export function smsSummary(msg: SmsMessage): string {
  switch (msg.type) {
    case 'image':
      return '[图片]'
    case 'time':
      return msg.content || '时间'
    default:
      return msg.content.replace(/\n/g, ' ').slice(0, 60) || '空短信'
  }
}

export function smsTypeLabel(type: SmsType): string {
  if (type === 'image') return '图片'
  if (type === 'time') return '时间'
  return '文字'
}

function msg(partial: Partial<SmsMessage>) {
  return createSmsMessage(partial)
}

function verification(): SmsMessage[] {
  return [
    msg({
      side: 'other',
      type: 'text',
      content: '【码艺坊】您的验证码是 836215，5 分钟内有效。请勿泄露给他人。',
      actionText: '相关资讯',
      showTime: true,
      timeText: '昨天 14:32',
    }),
    msg({ side: 'me', type: 'text', content: '好的，谢谢' }),
  ]
}

function delivery(): SmsMessage[] {
  return [
    msg({
      side: 'other',
      type: 'text',
      content: '【顺丰速运】您的快递已到菜鸟驿站，取件码 3-2-108，请及时领取。',
      actionText: '查看物流',
      showTime: true,
      timeText: '昨天 09:18',
    }),
    msg({ side: 'me', type: 'text', content: '收到，马上去取' }),
  ]
}

function bank(): SmsMessage[] {
  return [
    msg({
      side: 'other',
      type: 'text',
      content:
        '【招商银行】您账户 6225 于 12月12日 14:30 收入人民币 3,200.00 元，余额 8,642.35 元。',
      actionText: '查看账单',
      showTime: true,
      timeText: '昨天 14:30',
    }),
    msg({ side: 'me', type: 'text', content: '知道了' }),
  ]
}

function support(): SmsMessage[] {
  return [
    msg({
      side: 'me',
      type: 'text',
      content: '你好，我的订单什么时候发货？',
      showTime: true,
      timeText: '昨天 10:06',
    }),
    msg({
      side: 'other',
      type: 'text',
      content: '您好，订单已安排出库，预计今天 18:00 前发出，请留意物流信息。',
    }),
    msg({ side: 'me', type: 'text', content: '好的，谢谢' }),
  ]
}

function family(): SmsMessage[] {
  return [
    msg({
      side: 'other',
      type: 'text',
      content: '晚上回家吃饭吗？',
      showTime: true,
      timeText: '昨天 18:05',
    }),
    msg({ side: 'me', type: 'text', content: '回，七点左右到' }),
    msg({ side: 'other', type: 'text', content: '好，给你留饭' }),
  ]
}

export const SMS_TEMPLATES: SmsTemplate[] = [
  {
    id: 'verification',
    title: '验证码',
    desc: '常见 App 验证码短信',
    emoji: '🔐',
    contact: { name: '码艺坊', phone: '10658086' },
    build: verification,
  },
  {
    id: 'delivery',
    title: '快递通知',
    desc: '取件码 / 到站提醒',
    emoji: '📦',
    contact: { name: '顺丰速运', phone: '95338' },
    build: delivery,
  },
  {
    id: 'bank',
    title: '银行通知',
    desc: '入账 / 余额提醒',
    emoji: '🏦',
    contact: { name: '招商银行', phone: '95555' },
    build: bank,
  },
  {
    id: 'support',
    title: '客服沟通',
    desc: '订单 / 售后问答',
    emoji: '🎧',
    contact: { name: '在线客服', phone: '400-800-1234' },
    build: support,
  },
  {
    id: 'family',
    title: '亲友短信',
    desc: '日常问候对话',
    emoji: '🏠',
    contact: { name: '妈妈', phone: '138 0013 8000' },
    build: family,
  },
]

export function getSmsTemplate(id: string): SmsTemplate | undefined {
  return SMS_TEMPLATES.find((item) => item.id === id)
}

