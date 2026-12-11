<script setup lang="ts">
import { computed, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import type { ChatMessage, QuoteOption } from './types'
import {
  currentClock,
  fileKind,
  formatDuration,
  formatFileSize,
  isQuotable,
  isStickerImage,
  nowTimeLabel,
  parseFileSize,
} from './types'
import WechatEmoji from './WechatEmoji.vue'
import WechatEmojiPicker from './WechatEmojiPicker.vue'
import { WECHAT_EMOJI_LIST, WECHAT_EMOJI_MAP } from './wechatEmoji'

const props = defineProps<{
  msg: ChatMessage
  quotes: QuoteOption[]
  showSide?: boolean
}>()

const showEmojiPicker = ref(false)

const sizeText = computed({
  get: () => formatFileSize(props.msg.fileSize),
  set: (value: string) => {
    props.msg.fileSize = parseFileSize(value)
  },
})

function onQuoteChange(value: unknown) {
  if (value === undefined || value === null || value === '') {
    props.msg.quote = null
    return
  }
  const found = props.quotes.find((q) => q.id === String(value))
  props.msg.quote = found ? { id: found.id, name: found.name, text: found.text } : null
}

function appendEmoji(emoji: string) {
  props.msg.content = `${props.msg.content}${emoji}`
}

function pickSticker(char: string) {
  props.msg.sticker = char
}

function readDataUrl(file: File, onOk: (url: string) => void) {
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

function onImageFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  readDataUrl(file, (url) => {
    props.msg.imageUrl = url
  })
  input.value = ''
}

function onStickerFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  readDataUrl(file, (url) => {
    props.msg.sticker = url
  })
  input.value = ''
}

function onDocFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  props.msg.fileName = file.name
  props.msg.fileSize = file.size
  input.value = ''
}

function fillNow() {
  props.msg.content = nowTimeLabel()
}

function fillToday() {
  props.msg.content = `今天 ${currentClock()}`
}
</script>

<template>
  <div class="wx-fields">
    <div v-if="showSide" class="wx-field-row">
      <span class="wx-field-label">发送人</span>
      <a-radio-group v-model="msg.side" type="button" size="small">
        <a-radio value="other">对方</a-radio>
        <a-radio value="me">我</a-radio>
      </a-radio-group>
    </div>

    <!-- 文字 -->
    <template v-if="msg.type === 'text'">
      <a-textarea
        v-model="msg.content"
        placeholder="输入文字消息，支持 emoji 小表情……"
        :auto-size="{ minRows: 2, maxRows: 5 }"
        allow-clear
      />
      <div class="wx-emoji-toggle">
        <a-button size="small" @click="showEmojiPicker = !showEmojiPicker">
          {{ showEmojiPicker ? '收起微信表情' : `微信表情（${WECHAT_EMOJI_LIST.length}）` }}
        </a-button>
        <span class="wx-hint">点击表情插入到文字中</span>
      </div>
      <div v-if="showEmojiPicker" class="wx-emoji-panel">
        <WechatEmojiPicker :cell="26" :columns="10" @pick="appendEmoji" />
      </div>
    </template>

    <!-- 图片 -->
    <template v-else-if="msg.type === 'image'">
      <div class="wx-upload-row">
        <label class="wx-file-btn">
          {{ msg.imageUrl ? '更换图片' : '选择图片' }}
          <input type="file" accept="image/*" hidden @change="onImageFile" />
        </label>
        <button v-if="msg.imageUrl" type="button" class="wx-link" @click="msg.imageUrl = ''">
          移除
        </button>
        <span class="wx-hint">建议 4MB 以内，导出时按原图渲染</span>
      </div>
      <img v-if="msg.imageUrl" :src="msg.imageUrl" alt="图片预览" class="wx-thumb" />
    </template>

    <!-- 表情包 -->
    <template v-else-if="msg.type === 'sticker'">
      <div class="wx-emoji-toggle">
        <span class="wx-field-label">微信表情（{{ WECHAT_EMOJI_LIST.length }}）</span>
        <span class="wx-hint">点选后发送为独立表情，可上传自定义表情图</span>
      </div>
      <div class="wx-sticker-picker">
        <WechatEmojiPicker :cell="30" :columns="9" @pick="pickSticker" />
      </div>
      <div class="wx-upload-row">
        <label class="wx-file-btn">
          {{ isStickerImage(msg.sticker) ? '更换表情图' : '上传表情图' }}
          <input type="file" accept="image/*" hidden @change="onStickerFile" />
        </label>
        <span v-if="isStickerImage(msg.sticker)" class="wx-hint">当前使用自定义表情图</span>
        <span v-else-if="WECHAT_EMOJI_MAP[msg.sticker]" class="wx-hint">
          当前：<WechatEmoji :char="msg.sticker" :size="22" />
        </span>
        <span v-else class="wx-hint">也可以直接点上面的微信表情</span>
      </div>
    </template>

    <!-- 语音 -->
    <template v-else-if="msg.type === 'voice'">
      <div class="wx-field-row">
        <span class="wx-field-label">时长</span>
        <a-input-number v-model="msg.voiceSeconds" :min="1" :max="60" size="small" />
        <span class="wx-hint">秒（1–60），语音条会随秒数变长</span>
      </div>
      <a-textarea
        v-model="msg.voiceText"
        placeholder="语音转文字（选填，会显示在语音条下方）"
        :auto-size="{ minRows: 1, maxRows: 3 }"
      />
      <a-checkbox v-model="msg.voiceRead">对方已读（关闭后显示未读红点）</a-checkbox>
    </template>

    <!-- 文件 -->
    <template v-else-if="msg.type === 'file'">
      <div class="wx-field-row">
        <label class="wx-file-btn">
          选择文件
          <input type="file" hidden @change="onDocFile" />
        </label>
        <span class="wx-file-badge" :style="{ background: fileKind(msg.fileName).color }">
          {{ fileKind(msg.fileName).label }}
        </span>
        <span class="wx-hint">只读取文件名与大小，不上传</span>
      </div>
      <a-input v-model="msg.fileName" placeholder="文件名，例如：项目方案.pdf" allow-clear />
      <a-input v-model="sizeText" placeholder="文件大小，例如：2.5MB" allow-clear />
      <a-checkbox v-model="msg.fileDownloaded">
        文件已下载（关闭时显示微信 8.0.78 的虚线新图标）
      </a-checkbox>
    </template>

    <!-- 通话 -->
    <template v-else-if="msg.type === 'call'">
      <div class="wx-field-row">
        <a-radio-group v-model="msg.callType" type="button" size="small">
          <a-radio value="voice">语音通话</a-radio>
          <a-radio value="video">视频通话</a-radio>
        </a-radio-group>
        <a-select v-model="msg.callStatus" size="small" style="width: 116px">
          <a-option value="completed">已接听</a-option>
          <a-option value="missed">未接听</a-option>
          <a-option value="canceled">已取消</a-option>
          <a-option value="busy">对方忙线</a-option>
        </a-select>
      </div>
      <div v-if="msg.callStatus === 'completed'" class="wx-field-row">
        <span class="wx-field-label">通话时长</span>
        <a-input-number v-model="msg.callSeconds" :min="0" :max="36000" size="small" />
        <span class="wx-hint">{{ formatDuration(msg.callSeconds) }}</span>
      </div>
      <p class="wx-hint">通话记录在聊天流中居中显示，不带头像。</p>
    </template>

    <!-- 红包 -->
    <template v-else-if="msg.type === 'redpacket'">
      <div class="wx-field-row">
        <span class="wx-field-label">金额</span>
        <a-input-number
          v-model="msg.amount"
          :min="0"
          :precision="2"
          size="small"
          style="width: 140px"
        />
        <span class="wx-field-label">¥</span>
        <a-checkbox v-model="msg.claimed">已领取</a-checkbox>
      </div>
      <a-input
        v-model="msg.remark"
        placeholder="红包祝福语，例如：恭喜发财，大吉大利"
        allow-clear
      />
      <p class="wx-hint">
        未领取时显示祝福语 + 领取红包；勾选已领取后显示金额。
      </p>
    </template>

    <!-- 转账 -->
    <template v-else-if="msg.type === 'transfer'">
      <div class="wx-field-row">
        <span class="wx-field-label">金额</span>
        <a-input-number
          v-model="msg.amount"
          :min="0"
          :precision="2"
          size="small"
          style="width: 140px"
        />
        <span class="wx-field-label">¥</span>
        <a-checkbox v-model="msg.claimed">已收款</a-checkbox>
      </div>
      <a-input v-model="msg.remark" placeholder="转账说明，例如：房租" allow-clear />    </template>

    <!-- 时间 -->
    <template v-else-if="msg.type === 'time'">
      <div class="wx-field-row">
        <a-input
          v-model="msg.content"
          placeholder="例如：周三 23:11 / 2026年12月11日 20:15"
          allow-clear
        />
        <a-button size="small" @click="fillNow">现在</a-button>
        <a-button size="small" @click="fillToday">今天</a-button>
      </div>
    </template>

    <!-- 系统 / 撤回 / 好友 -->
    <template v-else-if="msg.type === 'system'">
      <a-textarea
        v-model="msg.content"
        placeholder="居中系统提示，例如：你已添加了甜甜，现在可以开始聊天了"
        :auto-size="{ minRows: 2, maxRows: 4 }"
      />
    </template>

    <template v-else-if="msg.type === 'recall'">
      <a-input v-model="msg.content" placeholder="你撤回了一条消息" allow-clear />
      <div class="wx-field-row">
        <a-button size="mini" @click="msg.content = '你撤回了一条消息'">你撤回</a-button>
        <a-button size="mini" @click="msg.content = '对方撤回了一条消息'">对方撤回</a-button>
      </div>
    </template>

    <template v-else-if="msg.type === 'friend'">
      <a-input
        v-model="msg.content"
        placeholder="我通过了你的朋友验证请求，现在我们可以开始聊天了"
        allow-clear
      />
      <a-button size="mini" @click="msg.content = '我通过了你的朋友验证请求，现在我们可以开始聊天了'">
        填入默认好友验证文案
      </a-button>
    </template>

    <!-- 引用 -->
    <div v-if="isQuotable(msg) && quotes.length" class="wx-field-row">
      <span class="wx-field-label">引用</span>
      <a-select
        :model-value="msg.quote?.id"
        placeholder="不引用"
        size="small"
        allow-clear
        style="flex: 1; min-width: 180px"
        @change="onQuoteChange"
      >
        <a-option v-for="q in quotes" :key="q.id" :value="q.id">{{ q.label }}</a-option>
      </a-select>
    </div>

    <!-- 时间分隔 -->
    <div class="wx-field-row">
      <a-checkbox v-model="msg.showTime">显示时间分隔</a-checkbox>
      <a-input
        v-if="msg.showTime"
        v-model="msg.timeText"
        size="small"
        placeholder="周三 23:11"
        allow-clear
        style="flex: 1; min-width: 140px"
      />
    </div>
  </div>
</template>

<style scoped>
.wx-fields {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.wx-field-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.wx-field-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.wx-hint {
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

.wx-upload-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.wx-file-btn {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--brand-600);
  cursor: pointer;
  background: rgb(99 102 241 / 8%);
  border-radius: 6px;
}

.wx-link {
  padding: 0;
  font-size: 0.75rem;
  color: var(--text-tertiary);
  cursor: pointer;
  background: none;
  border: 0;
}

.wx-link:hover {
  color: #ef4444;
}

.wx-thumb {
  width: 76px;
  height: 76px;
  object-fit: cover;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
}

.wx-emoji-toggle {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.wx-emoji-panel,
.wx-sticker-picker {
  max-height: 210px;
  padding: 6px;
  overflow-y: auto;
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
}

.wx-sticker-picker {
  max-height: 230px;
}

.wx-emoji-panel::-webkit-scrollbar,
.wx-sticker-picker::-webkit-scrollbar {
  width: 6px;
}

.wx-emoji-panel::-webkit-scrollbar-thumb,
.wx-sticker-picker::-webkit-scrollbar-thumb {
  background: var(--border-default);
  border-radius: 3px;
}

.wx-file-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 24px;
  font-size: 9px;
  font-weight: 700;
  color: #fff;
  border-radius: 4px;
}
</style>
