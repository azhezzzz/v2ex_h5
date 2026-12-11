# V2EX Glass H5 / PWA

面向移动端（特别是 iOS Safari / PWA）打造的简洁 V2EX 纯浏览客户端，追求接近原生 iOS App 的惯性滚动、跟手转场与 iOS 26 Liquid Glass 悬浮质感。

## 规范与设计文档（强制遵守）

- [CONVENTIONS.md](docs/CONVENTIONS.md) — 协作约定、参数化 `rem` / `px` 规范、Liquid Glass 与 Safari 避坑红线、Git 规范
- [DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md) — 全量 Design Tokens（`rem` 变量、`@theme inline` 映射、日/夜间色板、玻璃材质、排版、层级）
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — 目录结构、Vue Router + PageStack 导航分工、Cloudflare Pages Functions 边缘代理与 PWA/SW 策略

## 本地开发（底座初始化后可用）

```bash
npm install
npm run dev
```

## 类型检查与构建

```bash
npm run typecheck
npm run build
```

## Cloudflare Pages 部署与发版

- **部署形态**：Cloudflare Pages + Pages Functions 一体部署（项目名：`v2ex-h5`），`functions/api/v2ex/[[path]].ts` 随 `dist/` 同步部署为同源边缘反代。
- **自动发版**：本地运行 `npm run release`（`release-it`）升级版本号并推送 `v*` tag，触发 `.github/workflows/release.yml` 自动校验、构建并部署到 Cloudflare Pages Production（平时 push `main` 不触发线上发布）。
- **需配置的 GitHub Repository Secrets**：`CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`（`Account → Cloudflare Pages → Edit`）。
- **本地模拟 Cloudflare Pages（含 Functions 代理）**：

```bash
npm run build && npm run preview:cf
```
