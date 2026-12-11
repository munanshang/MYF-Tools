import type { CallStatus, ChatMessage, Side } from './types'
import {
  DEFAULT_STICKERS,
  STICKER_ALIASES,
  buildCallText,
  createMessage,
  formatDuration,
  formatFileSize,
  formatMoney,
  isQuotable,
  messageSummary,
  normalizeTime,
  parseFileSize,
  quoteSummary,
  typeLabel,
} from './types'

export interface ScriptParseOptions {
  meName: string
  otherName: string
}

export interface ScriptParseResult {
  messages: ChatMessage[]
  errors: string[]
}

export interface ChatStats {
  count: number
  chars: number
  redpacketTotal: number
  transferTotal: number
  images: number
  stickers: number
  voices: number
  files: number
}

const IMAGE_PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="220" viewBox="0 0 300 220">
      <rect width="300" height="220" rx="10" fill="#e8eaed"/>
      <rect x="96" y="66" width="108" height="78" rx="8" fill="#f7f8f9" stroke="#c9ccd1" stroke-width="2"/>
      <path d="M108 132l26-30 20 22 14-14 24 22z" fill="#c9ccd1"/>
      <circle cx="178" cy="88" r="8" fill="#c9ccd1"/>
      <text x="150" y="176" text-anchor="middle" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="20" fill="#9aa0a6">图片</text>
    </svg>`,
  )

const DEFAULT_REDPACKET_REMARK = '恭喜发财，大吉大利'
const DEFAULT_FRIEND_TEXT = '我通过了你的朋友验证请求，现在我们可以开始聊天了'

function decodeEscapes(text: string): string {
  return text.replace(/\\n/g, '\n')
}

function encodeEscapes(text: string): string {
  return text.replace(/\r?\n/g, '\\n')
}

function parseDurationText(raw: string): number | null {
  const s = String(raw || '').trim()
  if (!s) return null
  const m = s.match(/^(\d{1,3}):([0-5]?\d)$/)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  if (/^\d+$/.test(s)) return Number(s)
  return null
}

/** 找到 `[引用 昵称：内容]` 中真正闭合的右括号，内容里可以再出现方括号 */
function parseQuotePrefix(body: string): { name: string; text: string; rest: string } | null {
  if (!body.startsWith('[引用')) return null
  const colon = body.search(/[：:]/)
  if (colon < 0) return null
  const name = body.slice(3, colon).trim()
  if (!name) return null
  let depth = 0
  for (let i = colon + 1; i < body.length; i += 1) {
    const ch = body[i]
    if (ch === '[') depth += 1
    else if (ch === ']') {
      if (depth === 0) {
        const text = body.slice(colon + 1, i).trim().slice(0, 80)
        return { name, text, rest: body.slice(i + 1).trim() }
      }
      depth -= 1
    }
  }
  return null
}

function parseSticker(label: string): string {
  const value = label.trim()
  if (!value) return DEFAULT_STICKERS[0].emoji
  const found = DEFAULT_STICKERS.find((s) => s.name === value || s.emoji === value)
  if (found) return found.emoji
  if (STICKER_ALIASES[value]) return STICKER_ALIASES[value]
  // 单个 emoji 或短字符直接使用
  if (Array.from(value).length <= 2) return value
  return DEFAULT_STICKERS[0].emoji
}

function parseBody(
  rawBody: string,
  side: Side,
  options: ScriptParseOptions,
): ChatMessage | null {
  let body = rawBody.trim()
  if (!body) return null

  const quotePrefix = parseQuotePrefix(body)
  let quote: ChatMessage['quote'] = null
  if (quotePrefix) {
    quote = { name: quotePrefix.name, text: quotePrefix.text }
    body = quotePrefix.rest
  }

  const bracket = body.match(/^\[([^\]]+)\]\s*(.*)$/)
  if (!bracket) {
    return createMessage({
      side,
      type: 'text',
      content: decodeEscapes(body),
      quote,
    })
  }

  const head = bracket[1].trim()
  const restRaw = bracket[2].trim()
  const parts = head.split(/\s+/)
  const kind = parts[0]
  const rest = decodeEscapes(restRaw)

  if (kind === '图片' || kind === 'image') {
    return createMessage({
      side,
      type: 'image',
      imageUrl: IMAGE_PLACEHOLDER,
      content: rest,
      quote,
    })
  }

  if (kind === '表情包' || kind === '表情' || kind === 'emoji' || kind === 'sticker') {
    const label = (rest || parts.slice(1).join(' ')).trim()
    return createMessage({
      side,
      type: 'sticker',
      sticker: parseSticker(label),
      quote,
    })
  }

  if (kind === '语音' || kind === 'voice') {
    const seconds = Math.max(1, Math.min(60, Number.parseInt(parts[1], 10) || 3))
    let voiceText = rest.replace(/^转文字[:：]\s*/, '').trim()
    if (!voiceText) {
      const idx = head.indexOf('转文字')
      if (idx >= 0) voiceText = head.slice(idx).replace(/^转文字[:：]\s*/, '').trim()
    }
    return createMessage({
      side,
      type: 'voice',
      voiceSeconds: seconds,
      voiceText,
      quote,
    })
  }

  if (kind === '通话' || kind === 'call' || kind === '语音通话' || kind === '视频通话') {
    let callType: ChatMessage['callType'] = kind === '视频通话' ? 'video' : 'voice'
    let callStatus: CallStatus = 'completed'
    let callSeconds = 0
    const tokens = [...parts.slice(1), ...restRaw.split(/\s+/).filter(Boolean)]
    for (const token of tokens) {
      if (token === '视频') {
        callType = 'video'
        continue
      }
      if (token === '语音') {
        callType = 'voice'
        continue
      }
      if (token === '未接听' || token === '已拒绝') {
        callStatus = 'missed'
        continue
      }
      if (token === '已取消' || token === '已挂断') {
        callStatus = 'canceled'
        continue
      }
      if (token === '对方忙线' || token === '忙线') {
        callStatus = 'busy'
        continue
      }
      const dur = parseDurationText(token)
      if (dur !== null) callSeconds = dur
    }
    return createMessage({
      side,
      type: 'call',
      callType,
      callStatus,
      callSeconds,
    })
  }

  if (kind === '文件' || kind === 'file') {
    const segments = [...parts.slice(1)]
    if (restRaw) segments.push(...restRaw.split(/\s+/).filter(Boolean))
    let fileSize = 0
    if (segments.length > 1) {
      const last = segments[segments.length - 1]
      const size = parseFileSize(last)
      if (size > 0) {
        fileSize = size
        segments.pop()
      }
    }
    return createMessage({
      side,
      type: 'file',
      fileName: segments.join(' ') || '未命名文件',
      fileSize,
      quote,
    })
  }

  if (kind === '红包' || kind === 'redpacket') {
    let remark = [...parts.slice(2), ...(restRaw ? [restRaw] : [])].join(' ').trim()
    let claimed = false
    if (/[（(]已领取[)）]$/.test(remark)) {
      claimed = true
      remark = remark.replace(/[（(]已领取[)）]$/, '').trim()
    }
    return createMessage({
      side,
      type: 'redpacket',
      amount: Number.parseFloat(parts[1]) || 0,
      remark: remark || DEFAULT_REDPACKET_REMARK,
      claimed,
      quote,
    })
  }

  if (kind === '转账' || kind === 'transfer') {
    let remark = [...parts.slice(2), ...(restRaw ? [restRaw] : [])].join(' ').trim()
    let claimed = false
    if (/[（(]已收款[)）]$/.test(remark)) {
      claimed = true
      remark = remark.replace(/[（(]已收款[)）]$/, '').trim()
    }
    return createMessage({
      side,
      type: 'transfer',
      amount: Number.parseFloat(parts[1]) || 0,
      remark,
      claimed,
      quote,
    })
  }

  if (kind === '时间' || kind === 'time') {
    return createMessage({
      side,
      type: 'time',
      content: normalizeTime(rest || parts.slice(1).join(' ')),
    })
  }

  if (kind === '系统' || kind === 'system') {
    return createMessage({ side, type: 'system', content: rest })
  }

  if (kind === '撤回' || kind === 'recall') {
    const fallback =
      side === 'me' ? '你撤回了一条消息' : `${options.otherName || '对方'}撤回了一条消息`
    return createMessage({ side, type: 'recall', content: rest || fallback })
  }

  if (kind === '好友' || kind === 'friend') {
    return createMessage({ side, type: 'friend', content: rest || DEFAULT_FRIEND_TEXT })
  }

  // 未识别的方括号按普通文字处理，避免内容丢失
  return createMessage({ side, type: 'text', content: body, quote })
}

function findRoleColon(source: string): number {
  let depth = 0
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]
    if (ch === '[') depth += 1
    else if (ch === ']') depth = Math.max(0, depth - 1)
    else if ((ch === '：' || ch === ':') && depth === 0) return i
  }
  return -1
}

/** 批量脚本解析：一行一条，`昵称：内容`；支持方括号特殊消息与 [引用 昵称：内容] 前缀 */
export function parseScript(text: string, options: ScriptParseOptions): ScriptParseResult {
  const messages: ChatMessage[] = []
  const errors: string[] = []
  const lines = String(text || '').split(/\r?\n/)

  lines.forEach((line, index) => {
    const source = line.trim()
    if (!source) return
    const colon = findRoleColon(source)
    let who = ''
    let body = source
    if (colon >= 0) {
      who = source.slice(0, colon).trim()
      body = source.slice(colon + 1).trim()
    }
    if (!body) {
      errors.push(`第 ${index + 1} 行为空内容，已跳过`)
      return
    }
    if (!who) {
      // 没写角色时，方括号系统消息仍可解析
      if (body.startsWith('[')) {
        const parsed = parseBody(body, 'other', options)
        if (parsed) messages.push(parsed)
      } else {
        errors.push(`第 ${index + 1} 行缺少「昵称：」前缀`)
      }
      return
    }

    let side: Side
    if (who === '我' || who === '自己' || who === options.meName) {
      side = 'me'
    } else if (who === options.otherName) {
      side = 'other'
    } else if (who === '系统' && !body.startsWith('[')) {
      const parsed = createMessage({
        side: 'other',
        type: 'system',
        content: decodeEscapes(body),
      })
      messages.push(parsed)
      return
    } else {
      side = 'other'
    }

    const parsed = parseBody(body, side, options)
    if (parsed) messages.push(parsed)
    else errors.push(`第 ${index + 1} 行内容为空，已跳过`)
  })

  return { messages, errors }
}

function scriptLine(msg: ChatMessage, who: string): string {
  const quotePrefix =
    msg.quote && isQuotable(msg) ? `[引用 ${msg.quote.name}：${msg.quote.text}] ` : ''
  const amount = formatMoney(msg.amount).replace(/\.00$/, '')

  switch (msg.type) {
    case 'text':
      return `${who}：${quotePrefix}${encodeEscapes(msg.content)}`
    case 'image':
      return `${who}：${quotePrefix}[图片]${msg.content ? ` ${encodeEscapes(msg.content)}` : ''}`
    case 'sticker':
      return `${who}：${quotePrefix}[表情包 ${
        /^data:image\//i.test(msg.sticker) || /^https?:\/\//i.test(msg.sticker)
          ? '自定义表情'
          : msg.sticker
      }]`
    case 'voice':
      return `${who}：${quotePrefix}[语音 ${Math.max(1, msg.voiceSeconds)}]${
        msg.voiceText ? ` 转文字：${encodeEscapes(msg.voiceText)}` : ''
      }`
    case 'file':
      return `${who}：${quotePrefix}[文件 ${msg.fileName}${msg.fileSize ? ` ${formatFileSize(msg.fileSize)}` : ''}]`
    case 'call':
      return `[${msg.callType === 'video' ? '视频通话' : '通话'} ${
        msg.callStatus === 'completed' ? formatDuration(msg.callSeconds) : callStatusLabel(msg)
      }]`
    case 'redpacket':
      return `${who}：${quotePrefix}[红包 ${amount} ${msg.remark || DEFAULT_REDPACKET_REMARK}]${
        msg.claimed ? '（已领取）' : ''
      }`
    case 'transfer':
      return `${who}：${quotePrefix}[转账 ${amount}${msg.remark ? ` ${msg.remark}` : ''}${
        msg.claimed ? '（已收款）' : ''
      }]`
    case 'time':
      return `[时间 ${msg.content}]`
    case 'system':
      return `${who}：[系统] ${encodeEscapes(msg.content)}`
    case 'recall':
      return `${who}：[撤回${msg.content ? ` ${encodeEscapes(msg.content)}` : ''}]`
    case 'friend':
      return `${who}：[好友${msg.content ? ` ${encodeEscapes(msg.content)}` : ''}]`
    default:
      return `${who}：${encodeEscapes(msg.content)}`
  }
}

function callStatusLabel(msg: ChatMessage): string {
  return buildCallText(msg.callType, msg.callStatus, msg.callSeconds)
    .replace(/^(视频)?通话时长\s*/, '')
    .trim()
}

export function messagesToScript(
  messages: ChatMessage[],
  meName: string,
  otherName: string,
): string {
  return messages
    .map((m) => scriptLine(m, m.side === 'me' ? meName || '我' : otherName || '对方'))
    .join('\n')
}

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function messagesToCsv(
  messages: ChatMessage[],
  meName: string,
  otherName: string,
): string {
  const header = ['序号', '发送人', '类型', '内容', '时间标签']
  const rows = messages.map((m, index) => [
    String(index + 1),
    m.side === 'me' ? meName || '我' : otherName || '对方',
    typeLabel(m.type),
    messageSummary(m),
    m.showTime && m.timeText ? m.timeText : '',
  ])
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
}

export function buildStats(messages: ChatMessage[]): ChatStats {
  let chars = 0
  let redpacketTotal = 0
  let transferTotal = 0
  let images = 0
  let stickers = 0
  let voices = 0
  let files = 0

  for (const m of messages) {
    if (['text', 'system', 'recall', 'friend', 'time'].includes(m.type)) {
      chars += m.content.length
    }
    if (m.type === 'redpacket') redpacketTotal += Number(m.amount) || 0
    if (m.type === 'transfer') transferTotal += Number(m.amount) || 0
    if (m.type === 'image') images += 1
    if (m.type === 'sticker') stickers += 1
    if (m.type === 'voice') voices += 1
    if (m.type === 'file') files += 1
  }

  return {
    count: messages.length,
    chars,
    redpacketTotal: Math.round(redpacketTotal * 100) / 100,
    transferTotal: Math.round(transferTotal * 100) / 100,
    images,
    stickers,
    voices,
    files,
  }
}

/** 引用下拉里展示的摘要 */
export function quoteOptionLabel(msg: ChatMessage, name: string): string {
  return `${name}：${quoteSummary(msg) || typeLabel(msg.type)}`.slice(0, 48)
}
