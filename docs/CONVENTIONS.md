# 开发约定（Conventions）

> 本文只写「必须 / 禁止」。系统如何运作见 [ARCHITECTURE.md](./ARCHITECTURE.md)，Token 数值见 [DESIGN_TOKENS.md](./DESIGN_TOKENS.md)。

## 1. 技术栈与依赖

- **核心**：Vue 3.5（`<script setup lang="ts">`）、TypeScript strict、Vite 8、Tailwind CSS v4、`vue-router` v5（内置 `vue-router/vite` 文件路由）、`@vueuse/core`、`konsta` v5、`lucide-vue-next`、`vite-plugin-pwa`。
- **随阶段引入**：`@tanstack/vue-query` + 官方持久化插件、`idb-keyval`、`dompurify`（Phase 1）；`virtua`、`photoswipe`、`reka-ui`、`embla-carousel-vue` 仅在 Phase 3 确有需要时引入。
- **原则**：
  - **保持简单清晰，优先使用成熟现成库**：常见与核心能力（UI 组件、数据请求与持久化、本地存储、路由、HTML 清洗、虚拟列表、灯箱、抽屉、工具 hooks 等）直接采用主流成熟库，不重复造轮子；自研代码只保留极薄业务胶水层。
  - 没有用到的依赖不提前安装，随阶段按需引入。
  - 悬浮壳层与 iOS 基础组件优先复用 Konsta UI v5（不引入 Framework7、Ionic 等接管路由的重框架），固定浮层统一约束 `max-width: var(--vw-max)` 并配合 `glass.css` 做降级。
- **包管理**：只用 `npm`，提交 `package-lock.json`。

## 2. 目录与命名

- 组件 `PascalCase.vue`，按职责分 `components/nav`、`components/topic`、`components/overlay`。
- 页面放在 `src/pages/`，使用扁平点语法（`t.[id].vue`、`go.[name].vue`）；**禁止目录嵌套布局 `<RouterView>`**；每页用 `definePage({ meta })` 声明元信息。
- `vite.config.ts` 中 `VueRouter()` 必须位于 `Vue()` 之前。
- composable 以 `use` 开头（`camelCase.ts`）；类型集中在 `src/api/types.ts` 或模块同级 `types.ts`。

## 3. 单位与样式

- 根字号用纯 CSS 参数化 `rem`（`clamp` + `vmin`），**禁止 `lib-flexible`、`postcss-pxtorem`**。

| 场景 | 单位 |
| --- | --- |
| 字号、间距、尺寸、圆角、图标、触控热区 | `rem`（优先用 Token / Tailwind 类） |
| 正文与回复字号 | `calc(var(--text-md) * var(--reading-scale))` |
| 1px 分割线、描边、阴影偏移、模糊半径 | `px` |
| 安全区 | `env(safe-area-inset-*)`，可与 `rem` 用 `max()` / `calc()` 组合 |
| 固定浮层最大宽度 | `max-width: var(--vw-max); margin: 0 auto;` |

- **禁止硬编码**裸色值、魔法字号与随意的 `z-index`（如 `z-9999`），一律用 `tokens.css` 中的语义 Token。

## 4. 主题与 Liquid Glass

- 主题三态 `system` / `light` / `dark`。切换时必须同时更新 `<html data-theme>`、`documentElement.style.colorScheme` 与 `<meta name="theme-color">`；`index.html` 内联脚本在首帧前恢复主题与 `--reading-scale`。
- 已读和辅助文字降权后仍需满足 WCAG AA；可点击元素热区不小于 `var(--tap-min)`，并保留 `:focus-visible` 焦点样式。
- **玻璃只用于悬浮控制层**：顶栏按钮、底部 Tabbar、轻提示 / 更新条、Sheet 顶栏。
- **禁止用于**：帖子卡片、回复列表、Sheet 滚动主体、全屏背景；同一视口避免多层玻璃叠加。
- 只用 `backdrop-filter: blur() saturate()`，并且必须提供 `@supports not (backdrop-filter: blur(1px))` 实色降级。

## 5. iOS Safari / PWA

- 带 `transform` 的页面容器内**禁止 `position: fixed`**；悬浮控件挂在 `App.vue` 壳层，或在页面内用 `sticky`。
- **禁止用 JS 模拟滚动**；每页使用独立原生滚动容器（`overflow-y: auto; overscroll-behavior-y: contain`），高度用 `100dvh`（`100vh` 兜底）。
- **禁止全局 `touch-action: none`**；只有在确认接管手势且事件 `cancelable` 时才阻止默认滚动。
- Safari 浏览器态不做自定义右滑返回，也不在 `popstate` 时播放转场动画（避免与系统手势叠加）。
- 自研手势的优先级（从高到低）：图片灯箱 > Sheet 下拉关闭 > 右滑返回 > 横滑切 Tab > 垂直滚动 / 下拉刷新。
- 下拉刷新只在「落指时已在顶部且滚动静止」的单指下拉时触发，并保留显式刷新按钮。
- 遵守 `prefers-reduced-motion: reduce`。

## 6. 数据与安全

- **Service Worker 严禁缓存任何 API 请求与 `/app-config.json`**；离线数据只由 TanStack Query + IndexedDB 承担。
- 仓库与构建产物**禁止硬编码私人代理域名或 Token**；默认站点前缀为 `https://www.v2ex.com`，用户自定义代理仅存在浏览器本地 `localStorage`。
- 后续接入 v2 Token 时：
  - Query Key 中禁止放原始 Token，鉴权数据永不持久化；
  - 更换或清除 Token 时清空相关缓存；
  - 自定义代理与 Token 同时存在时，界面必须提示 Token 会发往该代理。
- 帖子与回复 HTML 一律经 `DOMPurify` 清洗；外链图片加 `referrerpolicy="no-referrer"`、`loading="lazy"`、`decoding="async"`；站内帖子与节点链接走应用内路由。
- 列表摘要只能作为 `placeholderData`，不得写入详情缓存。
- `app-config.json` 只放公开配置，禁止放任何敏感信息。

## 7. 验证、Git 与发版

- 提交前必须通过：`npm run typecheck`、`npm run build`、`npx wrangler deploy --dry-run`。
- 手势与流畅度以 iOS 真机 Safari / PWA 实测为准。
- 提交信息使用 Conventional Commits 英文类型前缀 + 中文描述，例如 `feat(nav): 实现页面缓存与滚动恢复`、`fix(api): 修复代理前缀末尾斜杠拼接`。
- 发版只用 `npm run release`；平时推送 `main` 不会触发部署。
