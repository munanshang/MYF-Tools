<script setup lang="ts">
import { computed } from 'vue'
import WechatEmoji from './WechatEmoji.vue'
import { WECHAT_EMOJI_LIST, WECHAT_EMOJI_MAP } from './wechatEmoji'

const props = withDefaults(
  defineProps<{
    cell?: number
    columns?: number
  }>(),
  { cell: 26, columns: 10 },
)

const emit = defineEmits<{
  (e: 'pick', char: string): void
}>()

/** 常用微信小表情排在前面，其余按雪碧图顺序补全 */
const PREFERRED = [
  '😀', '😄', '😁', '😂', '🤣', '😊', '😍', '🥰', '😘', '😎',
  '🤔', '😅', '😭', '😡', '👍', '👏', '🙏', '💪', '❤️', '🎉',
  '🔥', '✅', '🐶', '🌹', '☕', '🍉',
]

const items = computed(() => {
  const preferred = PREFERRED.filter((char) => WECHAT_EMOJI_MAP[char])
  const rest = WECHAT_EMOJI_LIST.filter((item) => !PREFERRED.includes(item.c))
  return [...preferred.map((char) => ({ c: char })), ...rest]
})

function pick(char: string) {
  emit('pick', char)
}
</script>

<template>
  <div
    class="wx-emoji-picker"
    :style="{ gridTemplateColumns: `repeat(${props.columns}, minmax(0, 1fr))` }"
  >
    <button
      v-for="item in items"
      :key="item.c"
      type="button"
      class="wx-emoji-pick"
      :title="item.c"
      @click="pick(item.c)"
    >
      <WechatEmoji :char="item.c" :size="props.cell" />
    </button>
  </div>
</template>

<style scoped>
.wx-emoji-picker {
  display: grid;
  gap: 2px;
  align-content: start;
}

.wx-emoji-pick {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 34px;
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
}

.wx-emoji-pick:hover {
  background: rgb(99 102 241 / 9%);
}
</style>
