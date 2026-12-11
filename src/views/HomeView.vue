<script setup lang="ts">
import { computed, ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { tools, getCategories, getToolsByCategory } from '../tools/registry'

const LAUNCH_DATE = new Date('2026-05-25T00:00:00+08:00')

let cachedPv: number | null = null
let cachedUv: number | null = null

const router = useRouter()

const categories = computed(() =>
  getCategories().map((name) => ({
    name,
    tools: getToolsByCategory(name),
  })),
)

const activeCat = ref('全部')
const query = ref('')
const resultsRef = ref<HTMLElement | null>(null)

const visibleCategories = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  const base =
    activeCat.value === '全部'
      ? categories.value
      : categories.value.filter((cat) => cat.name === activeCat.value)

  if (!keyword) return base

  return base
    .map((cat) => ({
      ...cat,
      tools: cat.tools.filter((tool) =>
        `${tool.title} ${tool.description} ${tool.category}`
          .toLowerCase()
          .includes(keyword),
      ),
    }))
    .filter((cat) => cat.tools.length > 0)
})

const resultCount = computed(() =>
  visibleCategories.value.reduce((sum, cat) => sum + cat.tools.length, 0),
)

const isFiltering = computed(
  () => activeCat.value !== '全部' || query.value.trim() !== '',
)

function selectCategory(name: string) {
  activeCat.value = name
  void nextTick(() => {
    resultsRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

function clearFilters() {
  activeCat.value = '全部'
  query.value = ''
}

function openTool(path: string) {
  router.push(path)
}

const sitePv = ref<number | null>(null)
const siteUv = ref<number | null>(null)
const statsSettled = ref(false)

async function loadBusuanzi(): Promise<void> {
  if (cachedPv !== null && cachedUv !== null) {
    sitePv.value = cachedPv
    siteUv.value = cachedUv
    statsSettled.value = true
    return
  }

  const cbName = 'BusuanziCallback_' + Math.floor(Math.random() * 1099511627776)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      statsSettled.value = true
      resolve()
    }, 5000)
    ;(window as unknown as Record<string, unknown>)[cbName] = (data: {
      site_pv: number
      site_uv: number
    }) => {
      clearTimeout(timer)
      cachedPv = data.site_pv
      cachedUv = data.site_uv
      sitePv.value = data.site_pv
      siteUv.value = data.site_uv
      statsSettled.value = true
      delete (window as unknown as Record<string, unknown>)[cbName]
      script.remove()
      resolve()
    }
    const script = document.createElement('script')
    script.src = `//busuanzi.ibruce.info/busuanzi?jsonpCallback=${cbName}`
    script.referrerPolicy = 'no-referrer-when-downgrade'
    document.head.appendChild(script)
  })
}

const uptime = ref('')

function updateUptime() {
  const diff = Date.now() - LAUNCH_DATE.getTime()
  const seconds = Math.floor(diff / 1000) % 60
  const minutes = Math.floor(diff / (1000 * 60)) % 60
  const hours = Math.floor(diff / (1000 * 60 * 60)) % 24
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const years = Math.floor(days / 365)
  const remainDays = days - years * 365

  const parts: string[] = []
  if (years) parts.push(`${years} 年`)
  if (remainDays) parts.push(`${remainDays} 天`)
  if (!years) {
    parts.push(
      `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    )
  }
  uptime.value = parts.join(' ')
}

let uptimeTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  updateUptime()
  uptimeTimer = setInterval(updateUptime, 1000)
  loadBusuanzi()
})

onUnmounted(() => {
  if (uptimeTimer) clearInterval(uptimeTimer)
})
</script>

<template>
  <div class="home">
    <section class="hero">
      <span class="hero-badge">开发者工具</span>
      <h1 class="hero-title">
        <span class="hero-title-gradient">码艺坊在线工具箱</span>
      </h1>
      <p class="hero-subtitle">
        共 {{ tools.length }} 款常用开发小工具，开箱即用
        <span class="hero-dot" aria-hidden="true">·</span>
        电脑与手机均可访问
      </p>

      <div class="hero-search">
        <a-input
          v-model="query"
          size="large"
          allow-clear
          placeholder="搜索工具，例如：JSON、二维码、微信……"
          aria-label="搜索工具"
        >
          <template #prefix>
            <icon-search />
          </template>
        </a-input>
      </div>

      <div class="stats-row">
        <template v-if="uptime">
          <div class="stat-item">
            <span class="stat-value">{{ uptime }}</span>
            <span class="stat-label">已稳定运行</span>
          </div>
          <div class="stat-divider" aria-hidden="true" />
        </template>
        <div class="stat-item">
          <span class="stat-value">{{ sitePv !== null ? sitePv.toLocaleString() : statsSettled ? '—' : '加载中...' }}</span>
          <span class="stat-label">总访问量</span>
        </div>
        <div class="stat-divider" aria-hidden="true" />
        <div class="stat-item">
          <span class="stat-value">{{ siteUv !== null ? siteUv.toLocaleString() : statsSettled ? '—' : '加载中...' }}</span>
          <span class="stat-label">总访客</span>
        </div>
      </div>
    </section>

    <div class="home-layout">
      <aside class="home-sidebar" aria-label="工具分类">
        <div class="sidebar-head">
          <span>工具分类</span>
          <span class="sidebar-total">{{ tools.length }}</span>
        </div>

        <button
          type="button"
          class="cat-link"
          :class="{ active: activeCat === '全部' }"
          :aria-pressed="activeCat === '全部'"
          @click="selectCategory('全部')"
        >
          <span>全部工具</span>
          <span class="cat-count">{{ tools.length }}</span>
        </button>

        <button
          v-for="cat in categories"
          :key="cat.name"
          type="button"
          class="cat-link"
          :class="{ active: activeCat === cat.name }"
          :aria-pressed="activeCat === cat.name"
          @click="selectCategory(cat.name)"
        >
          <span>{{ cat.name }}</span>
          <span class="cat-count">{{ cat.tools.length }}</span>
        </button>

        <p class="sidebar-tip">按分类筛选，或直接搜索工具名称与功能。</p>
      </aside>

      <div ref="resultsRef" class="home-main">
        <div class="mobile-cats" role="tablist" aria-label="工具分类">
          <button
            type="button"
            class="cat-chip"
            :class="{ active: activeCat === '全部' }"
            :aria-pressed="activeCat === '全部'"
            @click="selectCategory('全部')"
          >
            全部<span class="cat-chip-count">{{ tools.length }}</span>
          </button>
          <button
            v-for="cat in categories"
            :key="cat.name"
            type="button"
            class="cat-chip"
            :class="{ active: activeCat === cat.name }"
            :aria-pressed="activeCat === cat.name"
            @click="selectCategory(cat.name)"
          >
            {{ cat.name }}<span class="cat-chip-count">{{ cat.tools.length }}</span>
          </button>
        </div>

        <div v-if="isFiltering" class="result-bar">
          <span>
            找到 <b>{{ resultCount }}</b> 个工具
            <template v-if="activeCat !== '全部'"> · {{ activeCat }}</template>
            <template v-if="query.trim()"> · “{{ query.trim() }}”</template>
          </span>
          <a-button type="text" size="small" @click="clearFilters">清除筛选</a-button>
        </div>

        <section
          v-for="cat in visibleCategories"
          :key="cat.name"
          class="category-section"
        >
          <div class="category-head">
            <h2>{{ cat.name }}</h2>
            <span class="category-count">{{ cat.tools.length }}</span>
          </div>

          <div class="tool-grid">
            <a-card
              v-for="tool in cat.tools"
              :key="tool.id"
              class="tool-card"
              :bordered="false"
              hoverable
              @click="openTool(tool.path)"
            >
              <div class="tool-card-inner">
                <div class="tool-icon" aria-hidden="true">{{ tool.icon }}</div>
                <div class="tool-info">
                  <div class="tool-title">{{ tool.title }}</div>
                  <div class="tool-desc">{{ tool.description }}</div>
                </div>
                <icon-right class="tool-arrow" />
              </div>
            </a-card>
          </div>
        </section>

        <div v-if="!visibleCategories.length" class="empty-state">
          <p class="empty-icon" aria-hidden="true">🔍</p>
          <p class="empty-title">没有找到匹配的工具</p>
          <p class="empty-desc">换个关键词，或清除筛选查看全部工具。</p>
          <a-button type="primary" @click="clearFilters">查看全部工具</a-button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  padding-bottom: 12px;
}

/* ── Hero ───────────────────────────────────── */
.hero {
  margin-bottom: 28px;
  text-align: center;
  padding: 8px 0 4px;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  margin-bottom: 16px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--brand-600);
  background: var(--brand-gradient-subtle);
  border: 1px solid rgb(99 102 241 / 18%);
  border-radius: 999px;
}

.hero-title {
  margin: 0 0 12px;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.15;
}

.hero-title-gradient {
  background: linear-gradient(135deg, #0f172a 0%, #334155 40%, #4f46e5 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-subtitle {
  margin: 0 auto;
  max-width: 28em;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: var(--text-secondary);
}

.hero-dot {
  margin: 0 0.35em;
  color: var(--text-tertiary);
}

.hero-search {
  max-width: 560px;
  margin: 22px auto 0;
}

@media (min-width: 1280px) {
  .hero-search {
    max-width: 640px;
  }
}

.hero-search :deep(.arco-input-wrapper) {
  height: 48px;
  padding: 0 16px;
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--duration-fast) ease,
    box-shadow var(--duration-fast) ease;
}

.hero-search :deep(.arco-input-wrapper:hover) {
  border-color: rgb(99 102 241 / 22%);
}

.hero-search :deep(.arco-input-wrapper.arco-input-focus) {
  border-color: var(--brand-500);
  box-shadow: 0 0 0 4px rgb(99 102 241 / 10%);
}

.hero-search :deep(.arco-input) {
  font-size: 0.9375rem;
}

.hero-search :deep(.arco-input-prefix) {
  margin-right: 8px;
  color: var(--text-tertiary);
}

/* ── Stats ──────────────────────────────────── */
.stats-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  margin-top: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.stat-value {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--brand-600);
  font-variant-numeric: tabular-nums;
}

.stat-label {
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-tertiary);
}

.stat-divider {
  width: 1px;
  height: 24px;
  background: var(--border-subtle);
  flex-shrink: 0;
}

/* ── Layout ─────────────────────────────────── */
.home-layout {
  display: grid;
  gap: 24px;
}

.home-main {
  min-width: 0;
  scroll-margin-top: calc(var(--header-height) + 12px);
}

@media (min-width: 1024px) {
  .home-layout {
    grid-template-columns: 196px minmax(0, 1fr);
    align-items: start;
  }
}

@media (min-width: 1280px) {
  .home-layout {
    grid-template-columns: 220px minmax(0, 1fr);
    gap: 28px;
  }
}

@media (min-width: 1600px) {
  .home-layout {
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 32px;
  }
}

/* ── Sidebar ────────────────────────────────── */
.home-sidebar {
  display: none;
  padding: 14px;
  position: sticky;
  top: calc(var(--header-height) + 20px);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

@media (min-width: 1024px) {
  .home-sidebar {
    display: block;
  }
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 10px;
  margin-bottom: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-subtle);
}

.sidebar-total {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  background: var(--color-fill-2);
  border-radius: 999px;
}

.cat-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 9px;
  margin-bottom: 2px;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 8px;
  transition:
    color var(--duration-fast) ease,
    background var(--duration-fast) ease;
}

.cat-link:hover {
  color: var(--text-primary);
  background: var(--color-fill-2);
}

.cat-link.active {
  color: var(--brand-600);
  font-weight: 600;
  background: var(--brand-gradient-subtle);
}

.cat-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  background: var(--color-fill-2);
  border-radius: 999px;
}

.cat-link.active .cat-count {
  color: var(--brand-600);
  background: rgb(255 255 255 / 72%);
}

.sidebar-tip {
  margin: 12px 4px 0;
  font-size: 0.6875rem;
  line-height: 1.55;
  color: var(--text-tertiary);
}

/* ── Mobile category chips ──────────────────── */
.mobile-cats {
  display: flex;
  gap: 6px;
  padding: 2px 0 10px;
  margin-bottom: 4px;
  overflow-x: auto;
  position: sticky;
  top: var(--header-height);
  z-index: 60;
  background: var(--page-bg);
  scrollbar-width: none;
}

.mobile-cats::-webkit-scrollbar {
  display: none;
}

.cat-chip {
  flex: none;
  padding: 6px 12px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  white-space: nowrap;
  cursor: pointer;
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: 999px;
  transition:
    color var(--duration-fast) ease,
    background var(--duration-fast) ease,
    border-color var(--duration-fast) ease;
}

.cat-chip.active {
  font-weight: 600;
  color: var(--brand-700);
  background: rgb(99 102 241 / 10%);
  border-color: rgb(99 102 241 / 30%);
}

.cat-chip-count {
  margin-left: 4px;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
}

.cat-chip.active .cat-chip-count {
  color: var(--brand-600);
}

@media (min-width: 1024px) {
  .mobile-cats {
    display: none;
  }
}

/* ── Result bar ─────────────────────────────── */
.result-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 14px;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  background: var(--color-fill-1);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
}

.result-bar b {
  color: var(--brand-600);
}

/* ── Categories ─────────────────────────────── */
.category-section {
  margin-bottom: 28px;
}

.category-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px;
}

.category-head::before {
  content: '';
  width: 4px;
  height: 17px;
  background: var(--brand-gradient);
  border-radius: 2px;
}

.category-head h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text-primary);
}

.category-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 7px;
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  background: var(--color-fill-2);
  border-radius: 999px;
}

/* ── Tool cards ─────────────────────────────── */
.tool-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}

@media (min-width: 1600px) {
  .tool-grid {
    gap: 18px;
  }
}

.tool-card {
  height: 100%;
  cursor: pointer;
  background: var(--surface) !important;
  border: 1px solid var(--border-subtle) !important;
  border-radius: var(--radius-lg) !important;
  box-shadow: var(--shadow-card) !important;
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    border-color var(--duration-normal) var(--ease-out) !important;
}

.tool-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-card-hover) !important;
  border-color: rgb(99 102 241 / 15%) !important;
}

.tool-card :deep(.arco-card-body) {
  padding: 18px 20px !important;
}

.tool-card-inner {
  display: flex;
  align-items: center;
  gap: 14px;
}

.tool-icon {
  flex-shrink: 0;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background: var(--brand-gradient-subtle);
  border: 1px solid rgb(99 102 241 / 12%);
  color: var(--brand-600);
  font-weight: 700;
  font-size: 1rem;
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out);
}

.tool-card:hover .tool-icon {
  transform: scale(1.04);
  box-shadow: 0 4px 16px rgb(99 102 241 / 18%);
}

.tool-info {
  flex: 1;
  min-width: 0;
}

.tool-title {
  margin-bottom: 4px;
  font-size: 0.9375rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--text-primary);
}

.tool-desc {
  display: -webkit-box;
  overflow: hidden;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: var(--text-secondary);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.tool-arrow {
  flex-shrink: 0;
  font-size: 16px;
  color: var(--text-tertiary);
  transition:
    color var(--duration-fast) ease,
    transform var(--duration-normal) var(--ease-out);
}

.tool-card:hover .tool-arrow {
  color: var(--brand-500);
  transform: translateX(3px);
}

/* ── Empty state ────────────────────────────── */
.empty-state {
  padding: 52px 20px;
  text-align: center;
  background: var(--surface);
  border: 1px dashed var(--border-default);
  border-radius: var(--radius-lg);
}

.empty-icon {
  margin: 0 0 8px;
  font-size: 2rem;
  line-height: 1;
  opacity: 0.75;
}

.empty-title {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.empty-desc {
  margin: 0 0 16px;
  font-size: 0.8125rem;
  color: var(--text-secondary);
}

/* ── Responsive ─────────────────────────────── */
@media (max-width: 640px) {
  .stats-row {
    gap: 14px;
  }

  .stat-value {
    font-size: 1rem;
  }

  .hero-search {
    margin-top: 20px;
  }

  .tool-grid {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 768px) {
  .hero {
    margin-bottom: 36px;
    padding: 16px 0 8px;
  }

  .hero-title {
    font-size: 2.5rem;
  }

  .hero-subtitle {
    font-size: 1rem;
  }

  .tool-card :deep(.arco-card-body) {
    padding: 20px 22px !important;
  }
}
</style>
