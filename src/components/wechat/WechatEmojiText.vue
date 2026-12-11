<script setup lang="ts">
import { computed } from 'vue'
import WechatEmoji from './WechatEmoji.vue'
import { WECHAT_EMOJI_MAP } from './wechatEmoji'

const props = defineProps<{
  text: string
}>()

interface Segment {
  type: 'text' | 'emoji'
  value: string
}

const segments = computed<Segment[]>(() => {
  const source = props.text || ''
  const out: Segment[] = []
  let text = ''

  for (let i = 0; i < source.length; ) {
    let matched = ''
    const max = Math.min(12, source.length - i)
    for (let len = max; len >= 1; len -= 1) {
      const candidate = source.slice(i, i + len)
      if (WECHAT_EMOJI_MAP[candidate]) {
        matched = candidate
        break
      }
    }
    if (matched) {
      if (text) {
        out.push({ type: 'text', value: text })
        text = ''
      }
      out.push({ type: 'emoji', value: matched })
      i += matched.length
    } else {
      text += source.charAt(i)
      i += 1
    }
  }

  if (text) out.push({ type: 'text', value: text })
  return out
})
</script>

<template>
  <template v-for="(segment, index) in segments" :key="`${index}-${segment.value}`">
    <WechatEmoji
      v-if="segment.type === 'emoji'"
      :char="segment.value"
      :size="20"
    />
    <template v-else>{{ segment.value }}</template>
  </template>
</template>
