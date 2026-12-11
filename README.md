# 码艺坊在线工具箱

基于 **Vue 3 + Vite + Vue Router + [Arco Design Vue](https://arco.design/vue)** 的轻量工具网站。计算尽量在浏览器本地完成，适合日常开发与办公场景。

## 运行

```bash
npm install
npm run dev
```

构建生产包：

```bash
npm run build
npm run preview
```

## 项目结构

```
src/
  layouts/DefaultLayout.vue   # 顶栏 + 侧滑菜单 + 主内容
  views/HomeView.vue          # 首页工具导航
  views/tools/                # 各工具页面
  tools/registry.ts           # 工具注册表（导航与路由共用）
  utils/clipboard.ts          # 统一复制与 Toast
  utils/html.ts               # HTML 转义
  router/index.ts
  types/tool.ts
```

## 添加新工具

1. 在 `src/views/tools/` 新建页面组件，例如 `MyToolView.vue`
2. 在 `src/tools/registry.ts` 的 `tools` 数组中追加一项：

```ts
{
  id: 'my-tool',
  title: '我的工具',
  description: '简短说明',
  path: '/tools/my-tool',
  icon: '🔧',
  category: '编解码', // 或已有分类 / 新分类名
  component: () => import('../views/tools/MyToolView.vue'),
},
```

路由会根据 `registry` 自动生成，首页导航同步更新，无需再改 `router/index.ts`。

## 已内置工具

### 编解码

- JSON 格式化 / 压缩
- Base64 编解码（UTF-8）
- URL 编解码
- 二维码生成

### 文本处理

- 文本对比
- 大小写转换
- 正则测试
- 字数统计
- Markdown 预览

### 常用转换

- Unix 时间戳转换
- 进制转换
- 颜色转换
- UUID 生成
- IP 查询
- Token 计算

### 安全 / 摘要

- 哈希计算（MD5 / SHA-1 / SHA-256）

### 趣味生成

- 微信聊天记录（单聊截图，支持头像 / 时间 / 导出 PNG）
- 短信信息生成（安卓卡片 / iPhone 气泡两种样式，验证码、快递、银行、客服、亲友模板，支持 PNG 导出）
