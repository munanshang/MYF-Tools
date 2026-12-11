import type { ChatMessage } from './types'
import { createMessage } from './types'

export interface ChatPreset {
  id: string
  title: string
  desc: string
  emoji: string
  build: () => ChatMessage[]
}

const msg = (partial: Partial<ChatMessage>) => createMessage(partial)

function daily(): ChatMessage[] {
  return [
    msg({ side: 'other', type: 'text', content: '在吗？', showTime: true, timeText: '昨天 21:04' }),
    msg({ side: 'me', type: 'text', content: '在的，刚下班，怎么啦' }),
    msg({
      side: 'other',
      type: 'text',
      content: '周末那个展还去吗？我买了两张票 🎫',
    }),
    msg({ side: 'me', type: 'text', content: '去呀！周六下午两点，老地方见？' }),
    msg({ side: 'other', type: 'sticker', sticker: '🥳' }),
    msg({
      side: 'me',
      type: 'voice',
      voiceSeconds: 6,
      voiceText: '好，那到时候我提前十分钟到',
      showTime: true,
      timeText: '今天 12:02',
    }),
    msg({
      side: 'other',
      type: 'redpacket',
      amount: 88.88,
      remark: '买杯奶茶',
      claimed: false,
    }),
    msg({
      side: 'me',
      type: 'transfer',
      amount: 100,
      remark: '上次的饭钱',
      claimed: true,
    }),
  ]
}

function festival(): ChatMessage[] {
  return [
    msg({ side: 'other', type: 'time', content: '2月17日 00:00' }),
    msg({
      side: 'other',
      type: 'text',
      content: '新年快乐！新的一年也要顺顺利利 🧨',
    }),
    msg({
      side: 'me',
      type: 'redpacket',
      amount: 88.88,
      remark: '恭喜发财，大吉大利',
      claimed: false,
    }),
    msg({
      side: 'other',
      type: 'redpacket',
      amount: 66.66,
      remark: '岁岁平安',
      claimed: false,
    }),
    msg({ side: 'me', type: 'text', content: '谢谢老板！新年暴富 💰' }),
    msg({ side: 'other', type: 'sticker', sticker: '🎉' }),
  ]
}

function work(): ChatMessage[] {
  return [
    msg({ side: 'other', type: 'text', content: '方案我看了，整体没问题', showTime: true, timeText: '周一 09:12' }),
    msg({ side: 'me', type: 'file', fileName: '项目方案V2.pdf', fileSize: 2_621_440 }),
    msg({ side: 'other', type: 'text', content: '收到，我下午改一下细节' }),
    msg({ side: 'me', type: 'text', content: '辛苦啦，明天上午同步一下进度' }),
    msg({
      side: 'other',
      type: 'voice',
      voiceSeconds: 8,
      voiceText: '好的，有问题随时说',
      voiceRead: false,
    }),
    msg({ side: 'me', type: 'time', content: '周一 17:36' }),
    msg({ side: 'me', type: 'sticker', sticker: '👍' }),
  ]
}

function service(): ChatMessage[] {
  return [
    msg({
      side: 'other',
      type: 'system',
      content: '你好，我是客服小助手，请问有什么可以帮您？',
    }),
    msg({ side: 'other', type: 'text', content: '我的订单怎么还没发货？' }),
    msg({ side: 'me', type: 'text', content: '稍等，我帮您查一下订单状态' }),
    msg({ side: 'me', type: 'system', content: '正在为你查询…' }),
    msg({ side: 'me', type: 'text', content: '已联系仓库催促，今天会安排发出' }),
    msg({ side: 'other', type: 'text', content: '好的，谢谢' }),
    msg({ side: 'me', type: 'sticker', sticker: '🙏' }),
  ]
}

function payment(): ChatMessage[] {
  return [
    msg({ side: 'other', type: 'time', content: '今天 18:30' }),
    msg({
      side: 'other',
      type: 'transfer',
      amount: 200,
      remark: '上次的饭钱',
      claimed: true,
    }),
    msg({ side: 'me', type: 'text', content: '收到啦，谢谢～' }),
    msg({
      side: 'other',
      type: 'redpacket',
      amount: 52,
      remark: '周末快乐',
      claimed: true,
    }),
    msg({ side: 'me', type: 'sticker', sticker: '🥰' }),
    msg({
      side: 'me',
      type: 'system',
      content: '以上为模拟内容，仅用于演示',
    }),
  ]
}

export const CHAT_PRESETS: ChatPreset[] = [
  { id: 'daily', title: '日常问候', desc: '寒暄两句就成图', emoji: '💬', build: daily },
  { id: 'festival', title: '节日红包', desc: '红包 + 已领取', emoji: '🧧', build: festival },
  { id: 'work', title: '工作对接', desc: '任务与时间节点', emoji: '📁', build: work },
  { id: 'service', title: '客服沟通', desc: '问答式对话', emoji: '🎧', build: service },
  { id: 'payment', title: '收款记录', desc: '转账 + 已收款', emoji: '💰', build: payment },
]

export function getPreset(id: string): ChatPreset | undefined {
  return CHAT_PRESETS.find((p) => p.id === id)
}
