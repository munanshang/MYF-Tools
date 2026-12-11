<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import WechatIcon from '../wechat/WechatIcon.vue'
import type { SmsAppearance, SmsContact, SmsMessage } from './types'

const props = defineProps<{
  messages: SmsMessage[]
  contact: SmsContact
  appearance: SmsAppearance
  captureMode?: boolean
}>()

const rootEl = ref<HTMLElement | null>(null)
const bodyRef = ref<HTMLElement | null>(null)

defineExpose({ rootEl })

const isCard = computed(() => props.appearance.style === 'android')

const phoneClass = computed(() => ({
  [props.appearance.style]: true,
  'is-capture': !!props.captureMode,
}))

const avatarStyle = computed(() => ({
  background: props.contact.avatar ? '#f1f1f1' : props.contact.color,
}))

const initial = computed(() => {
  const name = props.contact.name.trim()
  return name ? Array.from(name)[0] : '?'
})

const showWifi = computed(() => {
  if (props.appearance.wifiBars <= 0) return false
  return isCard.value ? true : props.appearance.network === 'WiFi'
})

const speedParts = computed(() => {
  const parts = props.appearance.speed.trim().split(/\s+/)
  return {
    value: parts[0] || '0.00',
    unit: parts.slice(1).join(' ') || 'KB/s',
  }
})

const inputHint = computed(() => {
  if (!isCard.value) return '短信/彩信'
  return `${props.appearance.network === 'WiFi' ? '5G' : props.appearance.network} 消息`
})

async function scrollToBottom() {
  await nextTick()
  const el = bodyRef.value
  if (el) el.scrollTop = el.scrollHeight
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
  (capture) => {
    if (!capture) void scrollToBottom()
  },
)
</script>

<template>
  <div ref="rootEl" class="sms-phone" :class="phoneClass">
    <span class="sms-notch" aria-hidden="true" />
    <span class="sms-punch" aria-hidden="true" />

    <div class="sms-status">
      <div class="sms-status-left">
        <span class="sms-status-time">{{ appearance.time }}</span>
        <span v-if="isCard" class="sms-alarm" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="13" r="7" fill="none" stroke="currentColor" stroke-width="2" />
            <path
              d="M12 9.5v4l2.6 1.7M6 4.5 3.2 7.2M18 4.5l2.8 2.7"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </span>
      </div>

      <div class="sms-status-icons">
        <template v-if="isCard">
          <span class="sms-speed">
            <b>{{ speedParts.value }}</b>
            <i>{{ speedParts.unit }}</i>
          </span>
          <span class="sms-net">{{ appearance.network }}</span>
          <WechatIcon
            name="signal"
            :level="appearance.signal"
            :ios="false"
            class="sms-sig"
          />
          <WechatIcon
            v-if="showWifi"
            name="wifi"
            :level="appearance.wifiBars"
            :ios="false"
            class="sms-wifi"
          />
          <span class="sms-battery-text">{{ appearance.battery }}%</span>
          <span class="sms-status-circle" aria-hidden="true" />
        </template>
        <template v-else>
          <WechatIcon
            name="signal"
            :level="appearance.signal"
            :ios="true"
            class="sms-sig"
          />
          <WechatIcon
            v-if="showWifi"
            name="wifi"
            :level="appearance.wifiBars"
            :ios="true"
            class="sms-wifi"
          />
          <WechatIcon
            name="battery"
            :level="appearance.battery"
            class="sms-bat"
          />
        </template>
      </div>
    </div>

    <div class="sms-header" :class="{ 'is-card': isCard }">
      <button type="button" class="sms-back" aria-label="返回">
        <WechatIcon name="back" class="sms-back-icon" />
      </button>

      <template v-if="isCard">
        <div class="sms-number-title">{{ contact.phone || contact.name || '10086' }}</div>
        <div class="sms-header-actions">
          <span class="sms-checkbox" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <rect
                x="2.2"
                y="2.2"
                width="15.6"
                height="15.6"
                rx="3"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              />
              <path
                d="m6 10.2 2.7 2.6L14.2 7"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span class="sms-kebab" aria-hidden="true">⋮</span>
        </div>
      </template>

      <template v-else>
        <div class="sms-contact">
          <div class="sms-avatar" :style="avatarStyle">
            <img v-if="contact.avatar" :src="contact.avatar" :alt="contact.name" />
            <span v-else>{{ initial }}</span>
          </div>
          <div class="sms-contact-copy">
            <div class="sms-contact-name">{{ contact.name || '未知联系人' }}</div>
            <div class="sms-contact-phone">{{ contact.phone || '10086' }}</div>
          </div>
        </div>
        <div class="sms-header-right">
          <span class="sms-info">ⓘ</span>
        </div>
      </template>
    </div>

    <div ref="bodyRef" class="sms-body">
      <div class="sms-chat" :class="{ 'is-card': isCard }">
        <template v-for="m in messages" :key="m.id">
          <div v-if="m.showTime && m.timeText" class="sms-time">
            {{ m.timeText }}
          </div>
          <div v-if="m.type === 'time'" class="sms-time">
            {{ m.content }}
          </div>

          <template v-else-if="isCard">
            <div class="sms-card-row" :class="m.side">
              <div class="sms-card" :class="m.side">
                <img
                  v-if="m.type === 'image' && m.imageUrl"
                  :src="m.imageUrl"
                  class="sms-card-image"
                  alt="短信图片"
                />
                <div v-else-if="m.type === 'image'" class="sms-card-image-empty">
                  图片未选择
                </div>
                <p v-else class="sms-card-text">{{ m.content || ' ' }}</p>
                <button
                  v-if="m.actionText"
                  type="button"
                  class="sms-card-action"
                >
                  {{ m.actionText }}
                </button>
              </div>
            </div>
          </template>

          <div v-else class="sms-row" :class="m.side">
            <div v-if="m.type === 'image'" class="sms-image-wrap">
              <img
                v-if="m.imageUrl"
                :src="m.imageUrl"
                class="sms-image"
                alt="短信图片"
              />
              <div v-else class="sms-image-empty">图片未选择</div>
            </div>
            <div v-else class="sms-bubble">{{ m.content || ' ' }}</div>
          </div>
        </template>

        <p v-if="!messages.length" class="sms-empty">添加短信后，这里会实时预览</p>
      </div>
    </div>

    <div class="sms-input" :class="{ 'is-card': isCard }">
      <div class="sms-input-row">
        <span class="sms-plus" aria-hidden="true">+</span>

        <span v-if="isCard" class="sms-mic" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <rect
              x="9"
              y="3"
              width="6"
              height="11"
              rx="3"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            />
            <path
              d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20M9 20h6"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            />
          </svg>
        </span>

        <div class="sms-input-box" :class="{ 'is-card': isCard }">
          <span>{{ inputHint }}</span>
        </div>

        <button v-if="isCard" type="button" class="sms-send-text">发送</button>
        <span v-else class="sms-send" aria-hidden="true">↑</span>
      </div>

      <div class="sms-home"><i /></div>
    </div>
  </div>
</template>

<style scoped>
.sms-phone {
  --sms-bg: #fff;
  --sms-header: #f7f7f7;
  --sms-in: #e9e9eb;
  --sms-out: #34c759;
  --sms-time: #8e8e93;
  --sms-input: #f7f7f7;
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 390px;
  aspect-ratio: 390 / 844;
  margin: 0 auto;
  overflow: hidden;
  font-family:
    'PingFang SC',
    'Hiragino Sans GB',
    'Noto Sans SC',
    'Microsoft YaHei',
    system-ui,
    -apple-system,
    sans-serif;
  background: var(--sms-bg);
  border-radius: 30px;
  box-shadow:
    0 0 0 1px rgb(15 23 42 / 10%),
    0 18px 40px -18px rgb(15 23 42 / 28%);
}

.sms-phone.android {
  --sms-bg: #f2f2f2;
  --sms-header: #f7f7f7;
  --sms-in: #fff;
  --sms-out: #e8f1ff;
  --sms-time: #9a9a9a;
  --sms-input: #f7f7f7;
}

.sms-phone.is-capture {
  width: 390px;
  max-width: 390px;
  height: auto;
  aspect-ratio: auto;
  border-radius: 0;
  box-shadow: none;
}

.sms-notch,
.sms-punch {
  display: none;
  position: absolute;
  z-index: 30;
  pointer-events: none;
  background: #000;
}

.sms-phone.ios .sms-notch {
  display: block;
  top: 10px;
  left: 50%;
  width: 32%;
  height: 35px;
  border-radius: 20px;
  transform: translateX(-50%);
}

.sms-phone.android .sms-punch {
  display: block;
  top: 14px;
  left: 50%;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  transform: translateX(-50%);
}

/* ── Status bar ─────────────────────────────── */
.sms-status {
  display: flex;
  flex: none;
  align-items: center;
  height: 44px;
  padding: 0 16px;
  color: #111;
  background: var(--sms-header);
}

.sms-status-left {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.sms-status-time {
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
}

.sms-alarm {
  display: inline-flex;
  flex: none;
  width: 13px;
  height: 13px;
  color: #e8473f;
}

.sms-alarm svg {
  width: 100%;
  height: 100%;
}

.sms-status-icons {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
}

.sms-speed {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.02;
}

.sms-speed b {
  font-size: 9px;
  font-weight: 700;
}

.sms-speed i {
  font-size: 7.5px;
  font-style: normal;
  font-weight: 500;
}

.sms-sig {
  width: 20px;
  height: 12px;
}

.sms-wifi {
  width: 20px;
  height: 15px;
}

.sms-bat {
  width: 25px;
  height: 12px;
}

.sms-net {
  font-size: 11.5px;
  font-weight: 700;
}

.sms-battery-text {
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.sms-status-circle {
  position: relative;
  width: 13px;
  height: 13px;
  border: 1.5px solid #111;
  border-radius: 50%;
}

.sms-status-circle::after {
  content: '';
  position: absolute;
  top: 3.5px;
  right: 3px;
  width: 3px;
  height: 3px;
  background: #111;
  border-radius: 50%;
}

/* ── Header ─────────────────────────────────── */
.sms-header {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  height: 64px;
  padding: 0 10px;
  background: var(--sms-header);
  border-bottom: 0.5px solid rgb(0 0 0 / 8%);
}

.sms-header.is-card {
  height: 66px;
  padding: 0 12px;
}

.sms-back {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: #111;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.sms-back-icon {
  width: 9px;
  height: 17px;
}

.sms-number-title {
  flex: 1;
  min-width: 0;
  padding-left: 4px;
  overflow: hidden;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  color: #111;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sms-header-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 9px;
  padding-left: 8px;
}

.sms-checkbox {
  display: inline-flex;
  width: 20px;
  height: 20px;
  color: #333;
}

.sms-checkbox svg {
  width: 20px;
  height: 20px;
}

.sms-kebab {
  font-size: 22px;
  font-weight: 600;
  line-height: 1;
  color: #333;
  transform: translateY(-1px);
}

.sms-contact {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  justify-content: center;
  gap: 9px;
}

.sms-avatar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  overflow: hidden;
  font-size: 17px;
  font-weight: 600;
  color: #fff;
  border-radius: 50%;
}

.sms-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sms-contact-copy {
  min-width: 0;
  text-align: center;
}

.sms-contact-name {
  overflow: hidden;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.25;
  color: #111;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sms-contact-phone {
  overflow: hidden;
  font-size: 10.5px;
  line-height: 1.35;
  color: #8e8e93;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sms-header-right {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  width: 32px;
  height: 32px;
}

.sms-info {
  font-size: 19px;
  line-height: 1;
  color: #1a73e8;
}

.sms-phone.ios .sms-info {
  color: #007aff;
}

/* ── Body ───────────────────────────────────── */
.sms-body {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--sms-bg);
}

.sms-body::-webkit-scrollbar {
  width: 0;
  height: 0;
}

.sms-chat {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 100%;
  padding: 14px;
}

.sms-chat.is-card {
  gap: 8px;
  padding: 10px 0 12px;
}

.is-capture .sms-body {
  flex: none;
  overflow: visible;
}

.sms-time {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin: 8px 0;
  font-size: 11.5px;
  color: var(--sms-time);
  text-align: center;
}

.sms-chat.is-card .sms-time {
  margin: 10px 0 3px;
  font-size: 12.5px;
}

/* ── iOS bubbles ────────────────────────────── */
.sms-row {
  display: flex;
  width: 100%;
}

.sms-row.me {
  justify-content: flex-end;
}

.sms-bubble {
  box-sizing: border-box;
  max-width: 78%;
  padding: 9px 13px;
  font-size: 15.5px;
  line-height: 1.42;
  color: #111;
  word-break: break-word;
  white-space: pre-wrap;
  background: var(--sms-in);
  border-radius: 18px;
}

.sms-row.other .sms-bubble {
  border-bottom-left-radius: 5px;
}

.sms-row.me .sms-bubble {
  color: #fff;
  background: var(--sms-out);
  border-bottom-right-radius: 5px;
}

.sms-image-wrap {
  max-width: 78%;
  overflow: hidden;
  border-radius: 16px;
}

.sms-image {
  display: block;
  max-width: 220px;
  max-height: 240px;
  object-fit: cover;
  border-radius: 16px;
}

.sms-image-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 140px;
  height: 90px;
  font-size: 12px;
  color: #8e8e93;
  background: var(--sms-in);
  border-radius: 14px;
}

/* ── Android cards ──────────────────────────── */
.sms-card-row {
  display: flex;
  width: 100%;
}

.sms-card-row.me {
  justify-content: flex-end;
}

.sms-card {
  box-sizing: border-box;
  width: fit-content;
  max-width: calc(100% - 24px);
  padding: 14px 16px;
  margin: 0 12px;
  color: #111;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 0 0 0.5px rgb(0 0 0 / 4%);
}

.sms-card-row.me .sms-card {
  margin-right: 12px;
  margin-left: auto;
}

.sms-card-row.other .sms-card {
  margin-right: auto;
  margin-left: 12px;
}

.sms-card.me {
  background: #e8f1ff;
}

.sms-card-text {
  margin: 0;
  font-size: 16px;
  line-height: 1.55;
  color: #111;
  word-break: break-word;
  white-space: pre-wrap;
}

.sms-card-image {
  display: block;
  width: 220px;
  max-width: 100%;
  max-height: 260px;
  object-fit: cover;
  border-radius: 10px;
}

.sms-card-image-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 220px;
  max-width: 100%;
  height: 110px;
  font-size: 13px;
  color: #999;
  background: #f3f3f3;
  border-radius: 10px;
}

.sms-card-action {
  width: 100%;
  height: 32px;
  margin-top: 11px;
  font-size: 14px;
  font-weight: 500;
  color: #2563eb;
  cursor: default;
  background: #e8f1ff;
  border: 0;
  border-radius: 6px;
}

.sms-card.me .sms-card-action {
  background: #dbeafe;
}

.sms-empty {
  margin: 160px 0 0;
  font-size: 13px;
  color: #9a9a9a;
  text-align: center;
}

/* ── Input ──────────────────────────────────── */
.sms-input {
  flex: none;
  padding: 7px 10px 0;
  background: var(--sms-input);
  border-top: 0.5px solid rgb(0 0 0 / 8%);
}

.sms-input.is-card {
  padding: 8px 10px 0;
}

.sms-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sms-plus {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  font-size: 20px;
  font-weight: 300;
  line-height: 1;
  color: #111;
  border: 1.5px solid #111;
  border-radius: 50%;
}

.sms-input.is-card .sms-plus {
  width: 26px;
  height: 26px;
  font-size: 19px;
  border-width: 1.4px;
}

.sms-mic {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 22px;
  color: #111;
}

.sms-mic svg {
  width: 20px;
  height: 22px;
}

.sms-input-box {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  height: 36px;
  font-size: 14px;
  color: #b7b7b7;
  background: #fff;
  border: 0.5px solid #dcdcdc;
  border-radius: 18px;
}

.sms-input-box.is-card {
  justify-content: flex-start;
  height: 34px;
  padding: 0 9px;
  font-size: 13px;
  color: #b0b0b0;
  background: #f0f0f0;
  border: 0;
  border-radius: 7px;
}

.sms-send {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  color: #fff;
  background: var(--sms-out);
  border-radius: 50%;
}

.sms-send-text {
  flex: none;
  padding: 0 2px;
  font-size: 14px;
  font-weight: 500;
  color: #7fcdbb;
  white-space: nowrap;
  cursor: default;
  background: transparent;
  border: 0;
}

.sms-home {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 20px;
}

.sms-home i {
  display: block;
  width: 34%;
  max-width: 134px;
  height: 5px;
  background: #1a1a1a;
  border-radius: 3px;
}
</style>
