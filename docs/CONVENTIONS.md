# V2EX H5 / PWA 开发约定（Conventions）

> **强制约束**：本文档与 [DESIGN_TOKENS.md](./DESIGN_TOKENS.md)、[ARCHITECTURE.md](./ARCHITECTURE.md) 共同构成项目开发规范。**所有后续代码实现与评审必须严格遵守，不得擅自绕过。**

---

## 1. 协作与工程原则

- **职责分离**：架构设计与文档把关由主控协调，**所有具体业务代码与脚手架实现统一委托给编码 Agent 执行**，编码前必须先阅读 `docs/` 三份文档并严格对照实现。
- **优先复用成熟好库，最小化自研维护面**：
  - 必选核心：`Vue 3.5+` (`<script setup lang="ts">`) + `TypeScript (strict)` + `Vite 8` + `Tailwind CSS v4` + **`vue-router` v5（内置 `vue-router/vite` 文件路由）** + **`@vueuse/core`** + **`konsta` v5（iOS 26 玻璃组件）** + **`@tanstack/vue-query` + `@tanstack/query-persist-client-core` + `@tanstack/query-async-storage-persister`** + `idb-keyval` + `dompurify` + `lucide-vue-next` + `vite-plugin-pwa` v2。
  - 阶段性按需引入：`reka-ui`（Phase 3 可手势拖拽关闭的 `@某人` 对话 `Drawer`）、`virtua`（详情页长回复阶段）、`photoswipe`（图片灯箱阶段）、`embla-carousel-vue`（确定横滑 Tab 时）、`motion-v`（需要弹簧物理动效时）。
  - 自研代码收敛在薄层胶水与必须掌控的核心体验：`PageStack`（Keep-Alive + 跟手右滑返回）、阻尼下拉刷新、不打扰刷新调度器、`worker/index.ts` 边缘反代与本地个人库封装。
- **包管理器与发版**：统一使用 **`npm`**（提交 `package-lock.json`，不混用 `pnpm` / `yarn`）；版本发布统一走 **`release-it`（`npm run release`）** 推送 `v*` tag，经 GitHub Actions 校验后同步 `release` 分支触发 Cloudflare Workers 自动部署。
- **验证红线**：每次代码提交前必须通过 `npm run typecheck` 与 `npm run build`；关键手势与 60/120fps 流畅度必须以 **iOS 真机 Safari / PWA 实测** 为验收标准，不能仅凭 CSS 写法主观认定流畅。

---

## 2. 目录与命名规范

- **组件 (`src/components/`)**：使用 `PascalCase.vue`，按职责分目录：
  - `glass/`：基于 **Konsta UI v5** 封装的 Liquid Glass 壳层与按钮原语（补充 `672px` 最大宽度约束与 Safari 降级）
  - `nav/`：导航壳层与页面栈（`PageStackView.vue`、`FloatingTabbar.vue`、`FloatingHeader.vue`）
  - `topic/`：帖子与回复业务组件
  - `overlay/`：全局浮层（普通轻量弹窗优先用 Konsta，可手势拖拽关闭的 `MentionDrawer.vue` 用 **`reka-ui` `Drawer`**；另含 `PhotoLightbox.vue`、`PwaUpdateBanner.vue`）
- **文件路由页面 (`src/pages/`)**：采用 **`vue-router` v5 内置文件路由（`vue-router/vite`）**，统一使用**扁平点语法**（`index.vue`、`nodes.vue`、`library.vue`、`t.[id].vue`、`go.[name].vue`），**禁止使用目录嵌套 `<RouterView>` 布局**以免与 `PageStack` 冲突；每个页面顶部用 `definePage({ meta: { ... } })` 声明根 Tab、Tabbar 显隐与栈属性，自动生成的路由类型输出到 `typed-router.d.ts`。
- **路由与导航 (`src/router/`, `src/stores/navStack.ts`)**：`vue-router` v5（消费 `vue-router/auto-routes`）管 URL / History / 深链与刷新恢复，`navStack` 管 Keep-Alive 缓存与转场。
- **逻辑复用 (`src/composables/`)**：以 `use` 开头的 `camelCase.ts`；**优先直接使用 `@vueuse/core`**（主题、网络在线、页面可见性、滚动、`IntersectionObserver`、本地存储等），仅手写项目特有的领域与手势 hook（如 `useReadingScale.ts`、`usePwa.ts`、`useEdgeSwipeBack.ts`）。
- **状态与接口 (`src/stores/`, `src/api/`)**：`camelCase.ts`，类型集中定义于 `src/api/types.ts` 或模块同级 `types.ts`。

---

## 3. 单位约定：参数化 `rem` vs `px`

项目采用 **纯 CSS 参数化 `rem + vmin + clamp`**（参考 Ray 站方案并针对阅读场景解耦字号上限），**严禁引入 `lib-flexible` 或 `postcss-pxtorem`**：

- 基准设计稿宽度：`--design-width: 393`
- 基准根字号：`--rem-base: 16`（393px 下 **`1rem = 16px`**，原生对齐 Tailwind CSS v4 与 Konsta UI v5）
- 根字号范围：**`16px ~ 19.2px`**（`1.0x ~ 1.2x`，与容器宽度解耦，大屏不整体膨胀）
- 容器最大宽度：**`--app-max-width: 672`**（与 Ray 站一致，竖屏 `672px`，横屏 `min(100vh, 672px)`；横屏仅限制容器宽度，不改变 `vmin` 根字号计算）

### 何时用 `rem` / 何时用 `px`？

| 场景 | 规定单位 | 说明 |
| --- | --- | --- |
| 字号、行高、组件宽高、内外边距、gap、圆角、图标、触控热区 | **`rem`**（优先通过 Token / Tailwind `@theme inline` 类） | 在 393px~470px 手机区间随屏幕自然缩放 |
| 正文与回复阅读区字号 | **`calc(var(--text-md) * var(--reading-scale))`** | 响应用户字号偏好，不影响顶部按钮与底部胶囊 Tabbar |
| 1px 细分割线、高光描边、阴影偏移、模糊半径 | **`px`**（或 `0.5px` hairline） | 保持物理像素锐利度，不随缩放变粗发虚 |
| 安全区偏移 | **`env(safe-area-inset-*)`** | 结合 `max()` / `calc()` 叠加 `rem` |
| 页面与固定浮层最大宽度 | **`var(--vw-max)`** | 所有 `position: fixed` 的壳层组件与浮层必须同步限制 `max-width: var(--vw-max); margin: 0 auto;` |

> **禁止硬编码**：组件中禁止直接写裸色值（如 `#fff`、`#1c1c1e`）、魔法字号（如 `15px`）或随意写 `z-9999`，一律使用 `src/styles/tokens.css` 中的语义 Token。

---

## 4. 主题、可读性与 Liquid Glass 性能红线

1. **三态主题 + `color-scheme` 同步**：
   - 支持 `system` / `light` / `dark`，通过 `<html data-theme="light | dark">` 切换。
   - **必须同时设置** `document.documentElement.style.colorScheme` 与 `<meta name="theme-color">`，确保原生滚动条、输入框、iOS 状态栏一致无闪烁。
   - `index.html` 内联首屏防闪烁脚本，在首帧绘制前恢复主题与 `--reading-scale`。
2. **可读性底线**：
   - 已读帖子标题、时间戳、辅助文案即使降权也必须保证清晰可读（不低于 WCAG AA 次级文本对比度底线）。
   - 所有可点击按钮的最小触控热区不小于 `var(--tap-min)`（`2.75rem`，393px 下 `44px`），并保留 `:focus-visible` 焦点态。
3. **Liquid Glass 严格限制位置、面积与叠层**：
   - **允许使用**：底部悬浮胶囊 Tabbar、顶部独立圆形/胶囊玻璃按钮、轻量 Toast / PWA 更新条、大型 Sheet 的**顶栏/拖拽把手区域**（优先复用 Konsta UI v5 壳层组件，并显式限制其固定浮层宽度不超过 `var(--vw-max)`）。
   - **禁止使用**：帖子列表卡片、长回复列表项、大型 Sheet 的长滚动内容主体（主体必须用纯色 `--color-surface`）、全屏滚动背景；同一视口内避免多层玻璃上下叠加。
   - **兼容与降级**：基础效果只用 `backdrop-filter: blur() saturate()` + 双层高光描边，禁止依赖 Safari 不支持的 `backdrop-filter: url(#svg-filter)`；通过 `@supports not (backdrop-filter: blur(1px))` 提供实色降级背景 `--glass-fallback-bg`。

---

## 5. iOS Safari / PWA 布局与交互铁律

1. **避开 `transform` 破坏 `fixed`**：页面栈容器在推入/侧滑动画期间会带有 `transform`，这会形成新的 containing block 并导致内部 `position: fixed` 失效。**底部悬浮胶囊 Tabbar、顶部全局悬浮按钮、Sheet 与 Lightbox 必须挂载在 PageStack 变换容器外层（App 壳层）**，或采用页面内 `position: sticky`。
2. **绝不用 JS 模拟滚动**：每个页面栈层使用独立原生滚动容器（`overflow-y: auto; overscroll-behavior-y: contain`），布局高度优先使用 `100dvh`（以 `100vh` 兜底），真机重点验证安全区与软键盘弹出场景。
3. **手势与返回优先级（从高到低）**：
   1. `PhotoSwipe` 图片大图手势 / 关闭
   2. `MentionDrawer` / 弹窗 Sheet 下拉关闭
   3. `PageStack` 跟手右滑退栈（需方向锁定 `|dx| > |dy| * 1.2`，且避让 iOS Safari 浏览器态极左边缘）
   4. 首页 `Embla` 横滑切 Tab
   5. 垂直原生滚动与顶部阻尼下拉刷新
4. **外链与内容安全**：
   - 帖子/回复 HTML 一律经 `DOMPurify` 清洗，所有外部图片统一 `referrerpolicy="no-referrer"` + `loading="lazy"` + `decoding="async"`。
   - 拦截站内 V2EX 帖子/节点链接，通过路由压入 App 页面栈而非跳出浏览器。
5. **尊重无障碍动效设置**：全局遵守 `@media (prefers-reduced-motion: reduce)`。

---

## 6. 数据持久化、刷新与安全铁律

- **单一数据归属（杜绝双层缓存打架）**：
  - **Service Worker** 只管 App Shell 预缓存与限量 V2EX 域名图片缓存，**严禁缓存任何 API 响应**。
  - **本地数据三层职责分离**：`localStorage`（同步启动偏好 + 自定义 `apiBase`/`cdnBase`/`imageProxyTemplate` + 独立存放的 v2 Token）、`IndexedDB 个人库`（收藏、历史 500 条 LRU、已读 2000 条 LRU、节点总表）、`IndexedDB Query 快照`（仅匿名 v1 信息流与近期帖子白名单）。
- **列表预填不污染完整缓存**：从列表进详情时，仅将列表已有字段作为 `placeholderData` 立即展示首屏，**不得将可能不完整的摘要当成完整详情写入正式缓存**。
- **展示快照与刷新解耦**：后台静默刷新完成后，不得在用户阅读/滚动/转场中途强行重排当前列表；仅活动页在顶部静止态才静默替换，其余情况挂出轻量“有新内容 · 点此刷新”胶囊。
- **PTR 与分页手势底线**：
  - 下拉刷新仅允许“落指时已在顶部且滚动稳定”的单指下拉触发，同时必须保留显式点击刷新入口；严禁全局 `touch-action: none`。
  - 分页加载 `IntersectionObserver` 必须绑定当前页面的独立滚动容器为 `root`，禁止为了拼 `@某人` 对话链自动拉全部分页。
- **三层 Token 隔离与代理安全**：
  - 用户填写 V2EX API v2 Token 后，边缘代理（`private, no-store`、不打日志）、Service Worker（所有 API 直通网络）、TanStack Query（会话隔离标识，**严禁把原始 Token 写进 Query Key**，永不落盘持久化）三层彻底隔离；退出或更换 Token 时立即清空相关 Query 缓存。
  - 本站内置边缘代理 `/api/v2ex/*` 上游固定为 `https://www.v2ex.com/api`，**严禁开放任意目标域名中转**；用户可在设置页自定义前端 `apiBase`、`cdnBase` 与 `imageProxyTemplate`（带测试与恢复默认），自定义 `apiBase` 与 `v2Token` 并存时必须明确提示安全风险，切换 `apiBase` 时清空/刷新当前 Query 缓存。

---

## 7. Git 与发版规范

- 主分支：`main`（CF 生产分支切至 `release` 后，平时 push `main` 不触发线上部署）
- 线上发布：统一执行 `npm run release`（`release-it` 自动改版本号、打 `vX.Y.Z` tag 并推送），由 GitHub Actions 校验通过后推送 `release` 分支，触发 Cloudflare Workers (`v2ex-h5`) 自动构建部署
- 提交信息遵循 **Conventional Commits**，**描述统一使用中文**（保留标准英文类型前缀）：
  - `feat:` 新功能（如 `feat(nav): 实现保活页面栈与跟手右滑返回`）
  - `fix:` 修复问题（如 `fix(worker): 修复带 Token 请求缓存穿透问题`）
  - `style:` 样式或 Token 调整（如 `style(glass): 调整悬浮底栏暗色描边`）
  - `docs:` 文档更新（如 `docs: 约定提交信息统一使用中文`）
  - `chore:` 构建、依赖、部署配置（如 `chore(release): 发布 v0.1.1`）
  - `refactor:` 重构（如 `refactor(api): 抽取节点列表请求适配器`）
