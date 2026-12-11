<script setup lang="ts">
import { computed } from 'vue'
import { WECHAT_EMOJI_MAP, wechatEmojiStyle } from './wechatEmoji'

const props = withDefaults(
  defineProps<{
    char: string
    size?: number
  }>(),
  { size: 20 },
)

const entry = computed(() => WECHAT_EMOJI_MAP[props.char])
const style = computed(() =>
  entry.value ? wechatEmojiStyle(entry.value, props.size) : undefined,
)
</script>

<template>
  <span v-if="entry" class="wx-wechat-emoji" :style="style" :title="char" />
  <span
    v-else
    class="wx-wechat-emoji-fallback"
    :style="{ fontSize: `${size}px` }"
    :title="char"
  >
    {{ char }}
  </span>
</template>

<style scoped>
.wx-wechat-emoji {
  display: inline-block;
  flex: none;
  vertical-align: -0.18em;
  background-repeat: no-repeat;
}

.wx-wechat-emoji-fallback {
  display: inline-block;
  line-height: 1;
  vertical-align: -0.1em;
}
</style>
