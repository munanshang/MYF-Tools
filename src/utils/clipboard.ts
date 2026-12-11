import { Message } from '@arco-design/web-vue'

/** Copy text to clipboard with Arco toast feedback. */
export async function copyText(
  text: string,
  successMsg = '已复制到剪贴板',
): Promise<boolean> {
  if (!text) {
    Message.warning('没有可复制的内容')
    return false
  }
  try {
    await navigator.clipboard.writeText(text)
    Message.success(successMsg)
    return true
  } catch {
    Message.error('复制失败，请手动选择复制')
    return false
  }
}
