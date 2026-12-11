# AGENTS.md

本项目为 **V2EX Glass H5 / PWA**（Vue 3.5 + TypeScript + Vite 8 + Tailwind CSS v4 + Vue Router 5 + Konsta UI v5 + Cloudflare Workers with Static Assets）。

## 协作分工（主控与编码子 Agent）

- **主控协调会话（与用户直接对话的顶层 Agent）**：负责架构与方案讨论、维护 `docs/` 与 `AGENTS.md`、验收代码与 Git 提交；**不直接修改应用/脚手架代码，所有代码改动一律委托给编码子 Agent（默认使用 `codex / gpt-6.1-sol`）执行**。
- **被委托的编码子 Agent**：直接负责编写/修改代码并运行验收命令，**不再二次派生子 Agent**；未明确要求时不执行 `git commit` / `git push`。

## 必读规范（编码前强制阅读）

动手修改任何代码前，必须先阅读并严格遵守以下三份权威文档：

1. [docs/CONVENTIONS.md](docs/CONVENTIONS.md) — 技术栈约束、目录与命名、参数化 `rem`/`px`、`Liquid Glass` 性能红线、iOS Safari 避坑与安全铁律
2. [docs/DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md) — 全局参数化 `rem`、`@theme inline` 映射、日/夜间色板、玻璃材质、排版、动效与 Z-Index 层级
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — 目录结构、Vue Router 5 + `PageStack` 分工、本地三层存储、刷新/PTR 策略、Cloudflare Worker 反代与 CI/CD 流程

## 核心红线速查（不可绕过）

- **包管理器与发版**：只用 **`npm`**（维护 `package-lock.json`，禁止混用 `pnpm` / `yarn`）；线上发版统一走 `npm run release`（`release-it` 打 `v*` tag → GitHub Actions 校验后推送 `release` 分支触发 Cloudflare Workers 部署）；**Git 提交信息统一使用中文**（保留 Conventional Commits 英文类型前缀，如 `feat(nav): 实现保活页面栈`）。
- **优先复用现成好库**：路由用 `vue-router` v5 内置 `vue-router/vite`（`src/pages/` 扁平点语法，禁止目录嵌套 `<RouterView>` 布局，`VueRouter()` 插件必须位于 `Vue()` 之前）；通用能力优先用 `@vueuse/core`；玻璃壳层优先复用 `konsta` v5；可拖拽抽屉按需用 `reka-ui`。
- **样式与单位**：
  - 根字号采用纯 CSS 参数化 `rem`：`--design-width: 393`、`--rem-base: 16`、`--rem-max-px: 19.2`（`1.0x ~ 1.2x`）、`--app-max-width: 672`；严禁引入 `lib-flexible` 或 `postcss-pxtorem`。
  - 禁止在组件中硬编码裸色值、魔法字号或随意写 `z-9999`，统一使用 `src/styles/tokens.css` 语义 Token。
  - Liquid Glass 仅用于悬浮控制层（顶栏按钮、底部胶囊 Tabbar、轻提示、大 Sheet 顶栏），严禁用于帖子卡片、长回复项或大 Sheet 滚动主体；必须提供 `@supports not (backdrop-filter: blur(1px))` 实色降级。
- **iOS Safari 与壳层约束**：
  - 所有带 `transform` 的页面栈容器内部禁止放 `position: fixed`；悬浮 Tabbar、顶栏、Sheet、PhotoSwipe 挂在 App 外壳层，并统一约束 `max-width: var(--vw-max); margin: 0 auto;`。
  - 绝不用 JS 模拟滚动；主题切换必须同步 `<html data-theme>`、`document.documentElement.style.colorScheme` 与 `<meta name="theme-color">`。
- **缓存、离线与安全**：
  - Service Worker（`vite-plugin-pwa`）仅缓存 App Shell 与限量 V2EX 域名图片，**严禁缓存任何 `/api/*` 响应**。
  - `worker/index.ts` 上游固定为 `https://www.v2ex.com/api`（GET 白名单 + 参数白名单），严禁做成开放代理；带 `X-V2EX-Token` 请求三层隔离（边缘 `private, no-store` 不打日志 / SW 直通 / Query 永不落盘且 Key 严禁放原始 Token）。
  - 帖子与回复 HTML 一律经 `DOMPurify` 清洗，外链图片统一 `referrerpolicy="no-referrer"`。

## 提交前必须通过的校验

```bash
npm run typecheck
npm run build
npx wrangler deploy --dry-run
```
