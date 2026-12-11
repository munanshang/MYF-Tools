<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import WechatIcon from './WechatIcon.vue'
import WechatEmoji from './WechatEmoji.vue'
import WechatEmojiText from './WechatEmojiText.vue'
import { WECHAT_EMOJI_SPRITE } from './wechatEmoji'
import type { Appearance, ChatMessage, Party } from './types'
import {
  buildCallText,
  fileKind,
  formatFileSize,
  formatMoney,
  isStickerImage,
  voiceBubbleWidth,
} from './types'

const props = defineProps<{
  messages: ChatMessage[]
  other: Party
  me: Party
  appearance: Appearance
  captureMode?: boolean
}>()

const emit = defineEmits<{
  (e: 'remove', id: string): void
  (e: 'claim', id: string): void
}>()

const rootEl = ref<HTMLElement | null>(null)
const bodyRef = ref<HTMLElement | null>(null)

defineExpose({ rootEl })

const phoneClass = computed(() => ({
  [`model-${props.appearance.model}`]: true,
  'is-night': props.appearance.night,
  'is-earpiece': props.appearance.earpiece,
  'is-voice': props.appearance.voiceMode,
  'is-capture': !!props.captureMode,
}))

const title = computed(() => props.appearance.title.trim() || props.other.name.trim() || '微信')

const isIphone = computed(() => props.appearance.model.startsWith('iphone'))

const speedParts = computed(() =>
  props.appearance.speed.trim().split(/\s+/).filter(Boolean),
)

const bodyStyle = computed(() =>
  props.appearance.bgImage
    ? { backgroundImage: `url("${props.appearance.bgImage}")` }
    : undefined,
)

const avatarStyle = (party: Party) => ({
  background: party.avatar ? '#f1f1f1' : party.color,
})

const partyOf = (msg: ChatMessage) => (msg.side === 'me' ? props.me : props.other)

const callText = (msg: ChatMessage) =>
  buildCallText(msg.callType, msg.callStatus, msg.callSeconds)

const voiceWidth = (seconds: number) => `${voiceBubbleWidth(seconds)}px`

/** 把 #RRGGBB 转成带透明度的 rgba()，用于未下载文件图标的淡色底 */
function hexAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const r = Number.parseInt(value.slice(0, 2), 16)
  const g = Number.parseInt(value.slice(2, 4), 16)
  const b = Number.parseInt(value.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function cardClass(msg: ChatMessage) {
  return {
    'is-transfer': msg.type === 'transfer',
    'is-claimed': msg.claimed,
  }
}

function onCardClick(msg: ChatMessage) {
  if (props.captureMode) return
  emit('claim', msg.id)
}

const scrollToBottom = async () => {
  await nextTick()
  const el = bodyRef.value
  if (!el) return
  el.scrollTop = el.scrollHeight
}

watch(
  () => props.messages.map((m) => `${m.id}:${m.type}`).join('|'),
  () => {
    void scrollToBottom()
  },
  { immediate: true },
)

watch(
  () => props.captureMode,
  async (capture) => {
    if (capture) {
      await nextTick()
      // 进入长图模式后保持滚动位置；导出期间不需要滚动
      return
    }
    void scrollToBottom()
  },
)
</script>

<template>
  <div ref="rootEl" class="wx-phone" :class="phoneClass">
    <img :src="WECHAT_EMOJI_SPRITE" class="wx-emoji-preload" alt="" aria-hidden="true" />
    <span class="wx-notch" aria-hidden="true" />
    <span class="wx-punch" aria-hidden="true" />
    <span class="wx-earpiece" aria-hidden="true" />

    <div v-if="appearance.showStatusBar" class="wx-status">
      <span class="wx-status-time">{{ appearance.time }}</span>
      <div class="wx-status-icons">
        <span v-if="!isIphone && speedParts.length" class="wx-speed">
          <b>{{ speedParts[0] }}</b>
          <i v-if="speedParts.length > 1">{{ speedParts.slice(1).join(' ') }}</i>
        </span>
        <span v-if="appearance.network !== 'wifi'" class="wx-net-text">
          {{ appearance.network }}
        </span>
        <WechatIcon
          name="signal"
          :level="appearance.signal"
          :ios="isIphone"
          class="wx-sig"
        />
        <WechatIcon
          v-if="appearance.network === 'wifi' || appearance.showWifi"
          name="wifi"
          :level="appearance.wifiBars"
          :ios="isIphone"
          class="wx-wifi"
        />
        <WechatIcon
          v-if="isIphone"
          name="battery"
          :level="appearance.battery"
          :charging="appearance.charging"
          class="wx-bat"
        />
        <span
          v-else
          class="wx-battery"
          :class="{ 'is-charging': appearance.charging }"
        >
          <span class="wx-battery-num">{{ appearance.battery }}</span>
        </span>
        <WechatIcon v-if="appearance.charging" name="charge" class="wx-charge" />
      </div>
    </div>

    <div class="wx-nav">
      <div class="wx-nav-side wx-nav-left">
        <WechatIcon name="back" class="wx-back" />
        <span v-if="appearance.unread > 0" class="wx-badge">
          {{ appearance.unread > 99 ? '99+' : appearance.unread }}
        </span>
      </div>
      <div class="wx-nav-title">{{ title }}</div>
      <div class="wx-nav-side wx-nav-right">
        <WechatIcon name="more" class="wx-more" />
      </div>
    </div>

    <div ref="bodyRef" class="wx-body" :style="bodyStyle">
      <div class="wx-chat">
        <template v-for="m in messages" :key="m.id">
          <div v-if="m.showTime && m.timeText" class="wx-time">{{ m.timeText }}</div>

          <div v-if="m.type === 'time'" class="wx-time">{{ m.content }}</div>
          <div v-else-if="m.type === 'system'" class="wx-system">
            <span>{{ m.content }}</span>
          </div>
          <div v-else-if="m.type === 'recall' || m.type === 'friend'" class="wx-plain">
            {{ m.content }}
          </div>
          <div v-else-if="m.type === 'call'" class="wx-call">
            <WechatIcon
              :name="m.callType === 'video' ? 'video' : 'phone'"
              class="wx-call-icon"
            />
            <span>{{ callText(m) }}</span>
          </div>

          <div v-else class="wx-row" :class="m.side">
            <div class="wx-avatar" :style="avatarStyle(partyOf(m))">
              <img v-if="partyOf(m).avatar" :src="partyOf(m).avatar" :alt="partyOf(m).name" />
              <span v-else class="wx-avatar-emoji">{{ partyOf(m).emoji || '🙂' }}</span>
            </div>

            <div class="wx-main" :class="{ 'has-quote': m.quote }">
              <div v-if="m.quote" class="wx-quote">
                <span class="wx-quote-name">{{ m.quote.name }}</span>
                <span class="wx-quote-text">：{{ m.quote.text }}</span>
              </div>

              <!-- 文字 -->
              <div v-if="m.type === 'text'" class="wx-text">
                <WechatEmojiText :text="m.content || ' '" />
              </div>

              <!-- 图片 -->
              <template v-else-if="m.type === 'image'">
                <img v-if="m.imageUrl" :src="m.imageUrl" class="wx-image" alt="聊天图片" />
                <div v-else class="wx-image-empty">图片未选择</div>
              </template>

              <!-- 表情包 -->
              <template v-else-if="m.type === 'sticker'">
                <img
                  v-if="isStickerImage(m.sticker)"
                  :src="m.sticker"
                  class="wx-sticker"
                  alt="表情包"
                />
                <WechatEmoji
                  v-else
                  :char="m.sticker || '😀'"
                  :size="64"
                  class="wx-sticker-emoji"
                />
              </template>

              <!-- 语音 -->
              <template v-else-if="m.type === 'voice'">
                <div class="wx-voice" :style="{ width: voiceWidth(m.voiceSeconds) }">
                  <template v-if="m.side === 'me'">
                    <span class="wx-voice-sec">{{ Math.max(1, m.voiceSeconds) }}"</span>
                    <WechatIcon name="wave" class="wx-wave" />
                  </template>
                  <template v-else>
                    <WechatIcon name="wave" class="wx-wave wx-wave-other" />
                    <span class="wx-voice-sec">{{ Math.max(1, m.voiceSeconds) }}"</span>
                  </template>
                  <i v-if="!m.voiceRead && m.side === 'other'" class="wx-unread" />
                </div>
                <div v-if="m.voiceText" class="wx-transcript" :class="m.side">
                  {{ m.voiceText }}
                </div>
              </template>

              <!-- 文件（微信 8.0.78：文字在左、文件图标在右，未下载为虚线图标） -->
              <div v-else-if="m.type === 'file'" class="wx-file">
                <div class="wx-file-body">
                  <div class="wx-file-name">{{ m.fileName || '未命名文件' }}</div>
                  <div class="wx-file-meta">
                    {{ m.fileSize > 0 ? formatFileSize(m.fileSize) : '文件' }}
                    <span v-if="!m.fileDownloaded"> 未下载</span>
                  </div>
                </div>
                <div
                  class="wx-file-icon"
                  :class="{
                    'is-downloaded': m.fileDownloaded,
                    'is-short': fileKind(m.fileName).label.length <= 1,
                  }"
                  :style="{
                    '--file-color': fileKind(m.fileName).color,
                    background: m.fileDownloaded
                      ? fileKind(m.fileName).color
                      : hexAlpha(fileKind(m.fileName).color, 0.08),
                  }"
                >
                  <span>{{ fileKind(m.fileName).label }}</span>
                </div>
              </div>

              <!-- 红包 / 转账 -->
              <div
                v-else-if="m.type === 'redpacket' || m.type === 'transfer'"
                class="wx-card"
                :class="cardClass(m)"
                role="button"
                @click="onCardClick(m)"
              >
                <div class="wx-card-main">
                  <WechatIcon
                    v-if="m.type === 'redpacket' && !m.claimed"
                    name="envelope"
                    class="wx-card-glyph wx-card-glyph-envelope"
                  />
                  <WechatIcon
                    v-else-if="m.claimed"
                    name="check-circle"
                    class="wx-card-glyph"
                  />
                  <WechatIcon v-else name="transfer" class="wx-card-glyph" />

                  <div class="wx-card-copy">
                    <div class="wx-card-title">
                      <template v-if="m.type === 'redpacket'">
                        {{ m.claimed ? '已领取' : m.remark || '恭喜发财，大吉大利' }}
                      </template>
                      <template v-else>
                        {{
                          m.claimed
                            ? m.side === 'me'
                              ? '已被接收'
                              : '已收款'
                            : `¥${formatMoney(m.amount)}`
                        }}
                      </template>
                    </div>
                    <div class="wx-card-sub">
                      <template v-if="m.type === 'redpacket'">
                        {{ m.claimed ? `¥${formatMoney(m.amount)}` : '领取红包' }}
                      </template>
                      <template v-else>
                        {{
                          m.claimed
                            ? `¥${formatMoney(m.amount)}`
                            : m.remark || '请收款'
                        }}
                      </template>
                    </div>
                  </div>
                </div>
                <div v-if="m.type === 'redpacket' && !m.claimed" class="wx-card-divider" />
                <div class="wx-card-brand">
                  {{ m.type === 'redpacket' ? '微信红包' : '转账' }}
                </div>
              </div>

              <button
                v-if="!captureMode"
                type="button"
                class="wx-del"
                aria-label="删除这条消息"
                @click.stop="emit('remove', m.id)"
              >
                ×
              </button>
            </div>
          </div>
        </template>

        <p v-if="!messages.length" class="wx-empty">在左侧添加消息后，这里会实时预览</p>
      </div>
    </div>

    <div class="wx-input">
      <div class="wx-input-row">
        <WechatIcon
          :name="appearance.voiceMode ? 'keyboard' : 'voice-circle'"
          class="wx-ibtn"
        />
        <div v-if="appearance.voiceMode" class="wx-say">按住 说话</div>
        <div v-else class="wx-input-box" :class="{ 'has-hint': !isIphone }">
          <span v-if="!isIphone" class="wx-input-hint">可按住 转文字</span>
          <WechatIcon v-else name="voice-text" class="wx-input-voice-text" />
        </div>
        <WechatIcon name="emoji" class="wx-ibtn" />
        <WechatIcon name="plus" class="wx-ibtn" />
      </div>
      <div class="wx-home"><i /></div>
    </div>
  </div>
</template>

<style scoped>
/* ── 机身 ───────────────────────────────────────────────── */
.wx-phone {
  --wx-ink: #111;
  --wx-muted: #b2b2b2;
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 390px;
  aspect-ratio: 390 / 844;
  margin: 0 auto;
  overflow: hidden;
  border-radius: 22px;
  background: #ededed;
  color: var(--wx-ink);
  font-family:
    'PingFang SC',
    'Hiragino Sans GB',
    'Noto Sans SC',
    'Microsoft YaHei',
    system-ui,
    -apple-system,
    sans-serif;
  font-size: 15px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  box-shadow:
    0 0 0 1px rgb(15 23 42 / 10%),
    0 18px 40px -18px rgb(15 23 42 / 28%);
}

.wx-phone.is-earpiece {
  aspect-ratio: 390 / 620;
}

.wx-phone.is-capture {
  width: 390px;
  max-width: 390px;
  height: auto;
  aspect-ratio: auto;
  border-radius: 0;
  box-shadow: none;
}

.wx-emoji-preload {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
  z-index: -1;
}

/* 刘海 / 灵动岛 / 挖孔 */
.wx-notch,
.wx-punch,
.wx-earpiece {
  display: none;
  position: absolute;
  z-index: 30;
  pointer-events: none;
}

.model-iphone15 .wx-notch {
  display: block;
  top: 11px;
  left: 50%;
  width: 32%;
  height: 37px;
  border-radius: 20px;
  background: #000;
  transform: translateX(-50%);
}

.model-iphone15 .wx-status {
  padding: 0 20px;
}

.model-iphone14 .wx-notch {
  display: block;
  top: 0;
  left: 50%;
  width: 41%;
  height: 32px;
  border-radius: 0 0 20px 20px;
  background: #000;
  transform: translateX(-50%);
}

.model-iphone8 {
  border-radius: 8px;
}

.model-iphone8 .wx-earpiece {
  display: block;
  top: 14px;
  left: 50%;
  width: 58px;
  height: 7px;
  border-radius: 4px;
  background: #c9c9c9;
  box-shadow:
    0 0 0 1px rgb(0 0 0 / 8%),
    inset 0 1px 1px rgb(0 0 0 / 15%);
  transform: translateX(-50%);
}

.model-iphone8 .wx-status {
  height: 56px;
  padding-top: 12px;
}

.model-android .wx-punch,
.model-xiaomi .wx-punch,
.model-huawei .wx-punch {
  display: block;
  top: 14px;
  left: 50%;
  background: #000;
  transform: translateX(-50%);
}

.model-android .wx-punch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  box-shadow: 0 0 0 2px rgb(255 255 255 / 35%);
}

.model-xiaomi {
  border-radius: 26px;
}

.model-xiaomi .wx-punch {
  top: 13px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.model-huawei {
  border-radius: 24px;
}

.model-huawei .wx-punch {
  top: 12px;
  width: 26px;
  height: 12px;
  border-radius: 8px;
}

.model-android .wx-status,
.model-xiaomi .wx-status,
.model-huawei .wx-status {
  padding: 0 18px;
}

/* ── 状态栏 ─────────────────────────────────────────────── */
.wx-status {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 16px;
  background: #ededed;
  color: #111;
}

.wx-status-time {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.wx-status-icons {
  display: flex;
  align-items: center;
  gap: 5px;
}

.wx-speed {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-size: 9px;
  line-height: 1.05;
  letter-spacing: 0;
}

.wx-speed b {
  font-size: 10px;
  font-weight: 600;
}

.wx-speed i {
  font-size: 8px;
  font-style: normal;
  opacity: 0.9;
}

.wx-speed b {
  font-size: 10px;
  font-weight: 700;
}

.wx-speed i {
  font-size: 8px;
  font-style: normal;
  font-weight: 600;
  opacity: 0.9;
}

.wx-sig {
  width: 20px;
  height: 12px;
}

.wx-wifi {
  width: 20px;
  height: 15px;
}

.wx-bat {
  width: 25px;
  height: 12px;
}

.wx-battery {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 23px;
  height: 13px;
  background: #2c2c2c;
  border-radius: 4px;
}

.wx-battery::after {
  content: '';
  position: absolute;
  top: 4px;
  right: -2.5px;
  width: 2px;
  height: 5px;
  background: #b9b9b9;
  border-radius: 0 1px 1px 0;
}

.wx-battery-num {
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1;
  color: #fff;
  letter-spacing: -0.02em;
}

.wx-battery.is-charging {
  background: #34c759;
}

.wx-charge {
  width: 7px;
  height: 11px;
}

.wx-net-text {
  font-size: 12.5px;
  font-weight: 700;
}

/* ── 标题栏 ─────────────────────────────────────────────── */
.wx-nav {
  position: relative;
  z-index: 10;
  display: flex;
  flex: none;
  align-items: center;
  height: 44px;
  padding: 0 17px;
  background: #ededed;
  border-bottom: 0.5px solid #d5d5d5;
}

.wx-nav-side {
  display: flex;
  flex: none;
  align-items: center;
  width: 50px;
}

.wx-nav-left {
  gap: 6px;
}

.wx-nav-right {
  justify-content: flex-end;
}

.wx-nav-title {
  flex: 1;
  overflow: hidden;
  font-size: 17px;
  font-weight: 500;
  color: #111;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wx-back {
  width: 10px;
  height: 18px;
}

.wx-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  overflow: hidden;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  color: #353535;
  background: #d5d5d5;
  border-radius: 9px;
}

.wx-more {
  width: 23px;
  height: 5px;
}

/* ── 聊天区 ─────────────────────────────────────────────── */
.wx-body {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  background-color: #ededed;
  background-position: center;
  background-size: cover;
  overscroll-behavior: contain;
}

.wx-body::-webkit-scrollbar {
  width: 0;
  height: 0;
}

.wx-chat {
  min-height: 100%;
  padding: 12px;
}

.is-capture .wx-body {
  flex: none;
  overflow: visible;
}

.is-capture .wx-chat {
  min-height: 0;
}

.wx-empty {
  margin: 140px 0 0;
  font-size: 13px;
  color: #9a9a9a;
  text-align: center;
}

/* 时间 / 系统提示 */
.wx-time {
  margin: 4px 0 14px;
  font-size: 12px;
  color: #b2b2b2;
  text-align: center;
  letter-spacing: 0.01em;
}

.wx-system {
  margin: 4px 0 14px;
  text-align: center;
}

.wx-system span {
  display: inline-block;
  max-width: 78%;
  font-size: 12px;
  line-height: 1.5;
  color: #9a9a9a;
  word-break: break-word;
}

.wx-plain {
  max-width: 82%;
  margin: 4px auto 14px;
  font-size: 12px;
  line-height: 1.5;
  color: #9a9a9a;
  text-align: center;
  word-break: break-word;
}

/* 通话记录 */
.wx-call {
  display: flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  width: fit-content;
  max-width: 82%;
  margin: 6px auto 16px;
  padding: 3px 10px;
  font-size: 12px;
  line-height: 1.5;
  color: #8a8a8a;
  background: rgb(0 0 0 / 7%);
  border-radius: 4px;
}

.wx-call-icon {
  width: 13px;
  height: 13px;
}

/* 消息行 */
.wx-row {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 16px;
}

.wx-row.me {
  flex-direction: row-reverse;
}

.wx-avatar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  overflow: hidden;
  font-size: 21px;
  line-height: 1;
  background: #f1f1f1;
  border-radius: 5px;
}

.wx-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.wx-main {
  position: relative;
  min-width: 0;
  max-width: 236px;
}

.wx-main.has-quote {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: fit-content;
}

.wx-row.me .wx-main.has-quote {
  align-items: flex-end;
}

/* 引用块 */
.wx-quote {
  box-sizing: border-box;
  width: fit-content;
  max-width: 236px;
  margin-bottom: 4px;
  padding: 6px 9px;
  overflow: hidden;
  font-size: 12.5px;
  line-height: 1.45;
  color: #8a8a8a;
  background: rgb(0 0 0 / 6%);
  border-radius: 5px;
}

.wx-row.me .wx-quote {
  color: #7a7a7a;
  background: rgb(0 0 0 / 8%);
}

.wx-quote-name {
  font-weight: 400;
}

/* 文字气泡 */
.wx-text {
  position: relative;
  display: inline-block;
  box-sizing: border-box;
  max-width: 236px;
  padding: 9px 12px;
  font-size: 16px;
  line-height: 1.45;
  color: #111;
  word-break: break-word;
  white-space: pre-wrap;
  background: #fff;
  border-radius: 6px;
}

.wx-text::before {
  content: '';
  position: absolute;
  top: 16px;
  left: -4px;
  width: 8px;
  height: 8px;
  background: #fff;
  border-bottom-left-radius: 2px;
  transform: rotate(45deg);
}

.wx-row.me .wx-text {
  background: #96ED6B;
}

.wx-row.me .wx-text::before {
  right: -3px;
  left: auto;
  background: #96ED6B;
  border-bottom-left-radius: 0;
  border-top-right-radius: 2px;
}

/* 图片 */
.wx-image {
  display: block;
  max-width: 180px;
  max-height: 180px;
  object-fit: cover;
  background: #f4f4f4;
  border: 0;
  border-radius: 3px;
}

.wx-image-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 150px;
  height: 100px;
  font-size: 12px;
  color: #9a9a9a;
  background: #fff;
  border: 1px dashed #cfcfcf;
  border-radius: 5px;
}

/* 表情包 */
.wx-sticker {
  display: block;
  max-width: 132px;
  max-height: 132px;
  object-fit: contain;
}

.wx-sticker-emoji {
  display: block;
  font-size: 64px;
  line-height: 1.05;
  user-select: none;
}

/* 语音 */
.wx-voice {
  position: relative;
  display: flex;
  box-sizing: border-box;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 78px;
  max-width: 236px;
  padding: 9px 13px;
  font-size: 15px;
  color: #111;
  background: #fff;
  border-radius: 6px;
}

.wx-voice::before {
  content: '';
  position: absolute;
  top: 50%;
  left: -5px;
  border-top: 5px solid transparent;
  border-right: 5px solid #fff;
  border-bottom: 5px solid transparent;
  transform: translateY(-50%);
}

.wx-row.me .wx-voice {
  margin-left: auto;
  background: #96ED6B;
}

.wx-row.me .wx-voice::before {
  right: -5px;
  left: auto;
  border-right: 0;
  border-left: 5px solid #96ED6B;
}

.wx-wave {
  width: 20px;
  height: 20px;
  color: #111;
}

.wx-wave-other {
  transform: scaleX(-1);
}

.wx-voice-sec {
  font-size: 17px;
  letter-spacing: 0.02em;
}

.wx-unread {
  position: absolute;
  top: 9px;
  right: -9px;
  width: 9px;
  height: 9px;
  background: #e75e58;
  border-radius: 50%;
}

.wx-transcript {
  box-sizing: border-box;
  max-width: 236px;
  margin-top: 6px;
  padding: 8px 10px;
  font-size: 16px;
  line-height: 1.45;
  color: #191919;
  word-break: break-word;
  white-space: pre-wrap;
  background: #fff;
  border-radius: 6px;
}

.wx-row.me .wx-transcript {
  margin-left: auto;
  background: #c5ecab;
}

/* 文件 —— 微信 8.0.78：文字在左、图标在右，未下载为虚线图标 */
.wx-file {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 232px;
  max-width: 100%;
  padding: 11px 13px;
  color: #111;
  background: #fff;
  border-radius: 6px;
}

.wx-file::before {
  content: '';
  position: absolute;
  top: 14px;
  left: -5px;
  width: 0;
  height: 0;
  border-top: 5px solid transparent;
  border-right: 5px solid #fff;
  border-bottom: 5px solid transparent;
}

.wx-row.me .wx-file::before {
  right: -5px;
  left: auto;
  border-right: 0;
  border-left: 5px solid #fff;
}

.wx-file::after {
  display: block;
  clear: both;
  content: '';
}

.wx-file-icon {
  position: relative;
  float: right;
  display: flex;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 44px;
  margin-left: 10px;
  overflow: hidden;
  color: var(--file-color);
  background: #f7faff;
  border: 1.4px dashed var(--file-color);
  border-radius: 5px;
}

.wx-file-icon::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 0;
  height: 0;
  border-top: 10px solid rgb(255 255 255 / 90%);
  border-left: 10px solid transparent;
}

.wx-file-icon span {
  position: relative;
  z-index: 1;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  color: inherit;
  letter-spacing: 0.02em;
  transform: translateY(1px);
}

.wx-file-icon.is-downloaded {
  color: #fff;
  border-style: solid;
}

.wx-file-icon.is-short span {
  font-size: 17px;
}

.wx-file-body {
  min-width: 0;
  margin-right: 50px;
}

.wx-file-name {
  font-size: 15px;
  line-height: 1.3;
  color: #191919;
  word-break: break-all;
}

.wx-file-meta {
  margin-top: 4px;
  font-size: 12px;
  color: #b2b2b2;
}

/* 红包 / 转账 */
.wx-card {
  --card-left: #ffa747;
  --card-right: #f98201;
  position: relative;
  width: 246px;
  max-width: 100%;
  overflow: visible;
  color: #fff;
  cursor: pointer;
  background: linear-gradient(100deg, var(--card-left), var(--card-right));
  border-radius: 6px;
}

.wx-card.is-transfer {
  --card-left: #ffb04d;
  --card-right: #f28c1c;
}

.wx-card.is-claimed {
  --card-left: #fcce9d;
  --card-right: #fcce9d;
}

.wx-card::before {
  content: '';
  position: absolute;
  top: 16px;
  left: -5px;
  width: 0;
  height: 0;
  border-top: 5px solid transparent;
  border-right: 6px solid var(--card-left);
  border-bottom: 5px solid transparent;
}

.wx-row.me .wx-card::before {
  right: -5px;
  left: auto;
  border-right: 0;
  border-left: 6px solid var(--card-right);
}

.wx-card-main {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 13px 6px;
}

.wx-card-glyph {
  flex: none;
  width: 34px;
  height: 34px;
  color: currentColor;
}

.wx-card-glyph-envelope {
  width: 34px;
  height: 42px;
}

.wx-card.is-claimed .wx-card-main {
  padding: 12px 13px 4px;
}

.wx-card.is-claimed .wx-card-glyph {
  width: 40px;
  height: 40px;
}

.wx-card-copy {
  flex: 1;
  min-width: 0;
}

.wx-card-title {
  font-size: 15px;
  font-weight: 500;
  line-height: 1.35;
  color: #fff;
  word-break: break-word;
}

.wx-card.is-transfer .wx-card-title {
  font-size: 16px;
}

.wx-card.is-claimed .wx-card-title {
  font-size: 18px;
}

.wx-card-sub {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.35;
  color: #fff;
  word-break: break-word;
  opacity: 0.9;
}

.wx-card.is-claimed .wx-card-sub {
  font-size: 13px;
}

.wx-card-divider {
  height: 0.5px;
  margin: 0 13px 6px;
  background: rgb(255 255 255 / 38%);
}

.wx-card-brand {
  padding: 0 13px 9px;
  font-size: 11px;
  line-height: 1.2;
  color: #fff;
  opacity: 0.72;
}

.wx-card.is-claimed .wx-card-brand {
  opacity: 0.55;
}

.is-capture .wx-del {
  display: none !important;
}

/* 悬停删除 */
.wx-del {
  position: absolute;
  top: -10px;
  left: -26px;
  z-index: 5;
  display: none;
  width: 20px;
  height: 20px;
  padding: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 18px;
  color: #fff;
  text-align: center;
  cursor: pointer;
  background: #f5222d;
  border: 0;
  border-radius: 50%;
}

.wx-row.me .wx-del {
  right: -26px;
  left: auto;
}

.wx-row:hover .wx-del {
  display: block;
}

.is-capture .wx-del {
  display: none;
}

/* ── 输入栏 ─────────────────────────────────────────────── */
.wx-input {
  flex: none;
  padding: 6px 10px 0;
  background: #f7f7f7;
  border-top: 0.5px solid #dcdcdc;
}

.wx-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.wx-ibtn {
  width: 27px;
  height: 27px;
  color: #1a1a1a;
}

.wx-input-box {
  display: flex;
  box-sizing: border-box;
  flex: 1;
  align-items: center;
  justify-content: flex-end;
  height: 36px;
  padding: 0 10px;
  overflow: hidden;
  background: #fff;
  border: 0.5px solid #dcdcdc;
  border-radius: 18px;
}

.wx-input-box.has-hint {
  justify-content: center;
}

.wx-input-hint {
  font-size: 14px;
  color: #b7b7b7;
  letter-spacing: 0.02em;
}

.wx-input-voice-text {
  width: 20px;
  height: 20px;
  color: #b7b7b7;
}

.wx-say {
  flex: 1;
  height: 36px;
  font-size: 15px;
  line-height: 34px;
  color: #333;
  text-align: center;
  background: #fff;
  border: 0.5px solid #dcdcdc;
  border-radius: 18px;
}

.wx-home {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 22px;
}

.wx-home i {
  display: block;
  width: 34%;
  max-width: 134px;
  height: 5px;
  background: #1a1a1a;
  border-radius: 3px;
}

/* ── 夜间模式 ───────────────────────────────────────────── */
.wx-phone.is-night {
  --wx-ink: #e6e6e6;
  background: #111;
}

.is-night .wx-status,
.is-night .wx-nav {
  color: #e6e6e6;
  background: #1f1f1f;
}

.is-night .wx-nav {
  border-bottom-color: #2a2a2a;
}

.is-night .wx-nav-title {
  color: #e6e6e6;
}

.is-night .wx-badge {
  color: #e6e6e6;
  background: #3a3a3a;
}

.is-night .wx-body {
  background-color: #111;
}

.is-night .wx-text,
.is-night .wx-voice {
  color: #e6e6e6;
  background: #2c2c2c;
}

.is-night .wx-text::before {
  background: #2c2c2c;
}

.is-night .wx-row.me .wx-text,
.is-night .wx-row.me .wx-voice {
  color: #fff;
  background: #3eb575;
}

.is-night .wx-row.me .wx-text::before {
  background: #3eb575;
}

.is-night .wx-voice::before {
  border-right-color: #2c2c2c;
}

.is-night .wx-row.me .wx-voice::before {
  border-right-color: transparent;
  border-left-color: #3eb575;
}

.is-night .wx-wave {
  color: #e6e6e6;
}

.is-night .wx-transcript {
  color: #e5e5e5;
  background: #262626;
}

.is-night .wx-row.me .wx-transcript {
  color: #fff;
  background: #2f8a5c;
}

.is-night .wx-file {
  color: #e6e6e6;
  background: #2c2c2c;
}

.is-night .wx-file-name {
  color: #e6e6e6;
}

.is-night .wx-file-meta {
  color: #7a7a7a;
}

.is-night .wx-time,
.is-night .wx-plain {
  color: #6d6d6d;
}

.is-night .wx-system span {
  color: #cfcfcf;
}

.is-night .wx-call {
  color: #9a9a9a;
  background: rgb(255 255 255 / 10%);
}

.is-night .wx-quote {
  color: #a5a5a5;
  background: rgb(255 255 255 / 10%);
}

.is-night .wx-row.me .wx-quote {
  background: rgb(255 255 255 / 14%);
}

.is-night .wx-input {
  background: #1f1f1f;
}

.is-night .wx-ibtn {
  color: #e6e6e6;
}

.is-night .wx-input-box {
  background: #2c2c2c;
  border-color: #2c2c2c;
}

.is-night .wx-input-voice-text {
  color: #7a7a7a;
}

.is-night .wx-say {
  color: #cfcfcf;
  background: #2c2c2c;
  border-color: #2c2c2c;
}

.is-night .wx-home i {
  background: #e6e6e6;
}

.is-night .wx-avatar {
  background: #2c2c2c;
}

.is-night .wx-image-empty {
  color: #9a9a9a;
  background: #2c2c2c;
  border-color: #3a3a3a;
}
</style>

