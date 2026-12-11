<script setup lang="ts">
import { computed } from 'vue'
import { icons as weuiIcons } from '@iconify-json/weui'

/**
 * 微信界面图标。
 * 输入栏语音 / 表情 / 加号 / 更多等通用图标直接使用微信官方设计团队维护的
 * WeUI Icon（MIT，@iconify-json/weui）；返回、键盘、状态栏、红包、文件、
 * 语音波形等与真机线条更接近的图标保留精修 SVG。
 */
const props = withDefaults(
  defineProps<{
    name: string
    /** 信号格数 / WiFi 格数 / 电量百分比 */
    level?: number
    charging?: boolean
    /** iOS 机型使用细线 WiFi，安卓使用实心弧线 + 数据箭头 */
    ios?: boolean
  }>(),
  { level: 4, charging: false, ios: false },
)

interface IconDef {
  box: string
  body: string
}

/** WeUI 图标的 viewBox 收紧到实际内容，避免 24px 画布留白导致图标偏小 */
const WEUI_ICON_MAP: Record<string, { name: string; box: string }> = {
  more: { name: 'more-outlined', box: '3 10 18 4' },
  'voice-circle': { name: 'voice-outlined', box: '2 2 20 20' },
  emoji: { name: 'sticker-outlined', box: '2 2 20 20' },
  plus: { name: 'add2-outlined', box: '2 2 20 20' },
}

function weuiIcon(name: string): IconDef | null {
  const def = WEUI_ICON_MAP[name]
  if (!def) return null
  const icon = weuiIcons.icons[def.name]
  return icon ? { box: def.box, body: icon.body } : null
}

const ICONS: Record<string, IconDef> = {
  signal: { box: '0 0 20 12', body: '' },
  wifi: { box: '0 0 21 16', body: '' },
  battery: { box: '0 0 25 12', body: '' },
  back: {
    box: '0 0 10 18',
    body:
      '<path d="M8.4 1.4 1.6 9l6.8 7.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  more: {
    box: '0 0 26 5',
    body:
      '<circle cx="2.5" cy="2.5" r="2.2" fill="currentColor"/><circle cx="13" cy="2.5" r="2.2" fill="currentColor"/><circle cx="23.5" cy="2.5" r="2.2" fill="currentColor"/>',
  },
  'voice-circle': {
    box: '0 0 28 28',
    body:
      '<circle cx="14" cy="14" r="12.2" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M7.6 11.5 10 14l-2.4 2.5z" fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round"/>' +
      '<path d="M12.5 10.4c2 2.1 2 5.1 0 7.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M16.4 7.8c3.5 3.5 3.5 8.9 0 12.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
  keyboard: {
    box: '0 0 28 28',
    body:
      '<rect x="3.6" y="7.4" width="20.8" height="13.2" rx="2.8" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<g fill="currentColor">' +
      '<rect x="6.6" y="10.4" width="2" height="1.7" rx=".5"/><rect x="9.5" y="10.4" width="2" height="1.7" rx=".5"/>' +
      '<rect x="12.4" y="10.4" width="2" height="1.7" rx=".5"/><rect x="15.3" y="10.4" width="2" height="1.7" rx=".5"/>' +
      '<rect x="18.2" y="10.4" width="2" height="1.7" rx=".5"/>' +
      '<rect x="6.6" y="13.4" width="2" height="1.7" rx=".5"/><rect x="9.5" y="13.4" width="2" height="1.7" rx=".5"/>' +
      '<rect x="12.4" y="13.4" width="2" height="1.7" rx=".5"/><rect x="15.3" y="13.4" width="2" height="1.7" rx=".5"/>' +
      '<rect x="18.2" y="13.4" width="2" height="1.7" rx=".5"/>' +
      '<rect x="8.6" y="16.4" width="10.8" height="1.7" rx=".8"/>' +
      '</g>',
  },
  emoji: {
    box: '0 0 28 28',
    body:
      '<circle cx="14" cy="14" r="12.2" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<circle cx="10.2" cy="12" r="1.55" fill="currentColor"/>' +
      '<circle cx="17.8" cy="12" r="1.55" fill="currentColor"/>' +
      '<path d="M9.2 16.2c1.2 1.9 2.8 2.9 4.8 2.9s3.6-1 4.8-2.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
  plus: {
    box: '0 0 28 28',
    body:
      '<circle cx="14" cy="14" r="12.2" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M14 8.2v11.6M8.2 14h11.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },
  wave: {
    box: '0 0 20 20',
    body:
      '<path d="M11.4 5.4 17 10l-5.6 4.6z" fill="currentColor" stroke="currentColor" stroke-width=".5" stroke-linejoin="round"/>' +
      '<path d="M10 6.5c-2.2 2-2.2 5 0 7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M6.6 4.1c-3.4 3.4-3.4 8.4 0 11.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
  phone: {
    box: '0 0 24 24',
    body:
      '<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.3.2 2.5.57 3.6a1 1 0 0 1-.24 1z" fill="currentColor"/>',
  },
  video: {
    box: '0 0 24 24',
    body:
      '<path d="M4 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm13 5 5-3v10l-5-3z" fill="currentColor"/>',
  },
  transfer: {
    box: '0 0 34 34',
    body:
      '<circle cx="17" cy="17" r="15" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
      '<path d="M24 12.8H11m3.2-3.2L11 12.8l3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M10 21.2h13m-3.2 3.2 3.2-3.2-3.2-3.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'check-circle': {
    box: '0 0 34 34',
    body:
      '<circle cx="17" cy="17" r="15" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<path d="m10.4 17.4 4.4 4.4 8.8-9.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'transfer-done': {
    box: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="15.2" fill="#f2bd84"/>' +
      '<circle cx="16" cy="16" r="13.4" fill="none" stroke="#fff" stroke-width="1.3" opacity=".85"/>' +
      '<path d="m10.4 16.4 3.7 3.7 7.4-8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  envelope: {
    box: '0 0 34 42',
    body:
      '<rect x="1" y="1" width="32" height="40" rx="3.4" fill="#ed301b"/>' +
      '<path d="M1 9.6c5.4 5 10.6 6.8 16 6.8s10.6-1.8 16-6.8V4.4A3.4 3.4 0 0 0 29.6 1H4.4A3.4 3.4 0 0 0 1 4.4z" fill="#c9301c" opacity=".6"/>' +
      '<circle cx="17" cy="18.4" r="7.6" fill="#f7d08a"/>' +
      '<path d="M13.1 15.3 17 19.1l3.9-3.8M17 19.1v6.2M13.8 21.3h6.4M13.8 23.7h6.4" fill="none" stroke="#e63a2e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'voice-text': {
    box: '0 0 22 22',
    body:
      '<rect x="2.2" y="4" width="17.6" height="13.4" rx="3.2" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
      '<rect x="8.8" y="6.7" width="3.6" height="6.2" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
      '<path d="M7 11.5a3.5 3.5 0 0 0 7 0M10.5 15v1.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  },
  charge: {
    box: '0 0 8 12',
    body: '<path d="M4.6 0 0 7h3.1L2.4 12 8 4.9H4.7z" fill="currentColor"/>',
  },
  check: {
    box: '0 0 24 24',
    body:
      '<path d="m5 12.5 4.6 4.6L19 6.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  },
}

const icon = computed<IconDef>(
  () => weuiIcon(props.name) || ICONS[props.name] || { box: '0 0 24 24', body: '' },
)

const level = computed(() => Math.max(0, Math.min(4, Math.round(Number(props.level) || 0))))
const wifiLevel = computed(() => Math.max(0, Math.min(3, Math.round(Number(props.level) || 0))))
const batteryLevel = computed(() =>
  Math.max(0, Math.min(100, Math.round(Number(props.level) || 0))),
)
</script>

<template>
  <svg
    class="wx-icon"
    :viewBox="icon.box"
    preserveAspectRatio="xMidYMid meet"
    fill="none"
    aria-hidden="true"
  >
    <template v-if="name === 'signal'">
      <rect
        v-for="(h, i) in [4.5, 7, 9.5, 12]"
        :key="i"
        :x="i * 5.2"
        :y="12 - h"
        width="3.8"
        :height="h"
        rx="1.6"
        fill="currentColor"
        :fill-opacity="i < level ? 1 : 0.28"
      />
    </template>

    <template v-else-if="name === 'wifi'">
      <template v-if="ios">
        <circle cx="9" cy="11.7" r="1.6" fill="currentColor" />
        <path
          v-if="wifiLevel >= 1"
          d="M5.1 9a5.6 5.6 0 0 1 7.8 0"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        />
        <path
          v-if="wifiLevel >= 2"
          d="M2.5 6.3a9.3 9.3 0 0 1 13 0"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        />
        <path
          v-if="wifiLevel >= 3"
          d="M.9 3.6a13 13 0 0 1 16.2 0"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        />
      </template>
      <template v-else>
        <path
          v-if="wifiLevel >= 3"
          d="M2.2 5.3a9.6 9.6 0 0 1 15.6 0"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
        />
        <path
          v-if="wifiLevel >= 2"
          d="M5.5 9a5.8 5.8 0 0 1 9 0"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
        />
        <path
          v-if="wifiLevel >= 1"
          d="M8.3 12.3a2.6 2.6 0 0 1 3.4 0"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
        />
        <path d="M8.9 12.8h2.2L10 14.5z" fill="currentColor" />
        <path d="M16.9 11.2 18.1 10l1.2 1.2z" fill="currentColor" />
        <path d="M16.9 14.4 18.1 15.6l1.2-1.2z" fill="currentColor" />
      </template>
    </template>

    <template v-else-if="name === 'battery'">
      <rect
        x=".7"
        y=".7"
        width="21.6"
        height="10.6"
        rx="3.1"
        stroke="currentColor"
        stroke-width="1.3"
        opacity=".9"
      />
      <rect
        x="2.4"
        y="2.4"
        :width="Math.max(1.6, (batteryLevel / 100) * 18.2)"
        height="7.2"
        rx="1.6"
        :fill="charging ? '#34c759' : batteryLevel <= 20 ? '#ff3b30' : 'currentColor'"
      />
      <path d="M23.2 4.1v3.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".8" />
    </template>

    <g v-else v-html="icon.body" />
  </svg>
</template>

<style scoped>
.wx-icon {
  display: block;
  width: 1em;
  height: 1em;
  flex: none;
  overflow: visible;
}
</style>
