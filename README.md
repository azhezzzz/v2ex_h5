# V2EX Glass H5 / PWA

面向移动端（特别是 iOS Safari / PWA）打造的简洁 V2EX 纯浏览客户端，追求接近原生 iOS App 的惯性滚动、跟手转场与 iOS 26 Liquid Glass 悬浮质感。

## 规范与设计文档（强制遵守）

- [CONVENTIONS.md](docs/CONVENTIONS.md) — 协作约定、参数化 `rem` / `px` 规范、Liquid Glass 与 Safari 避坑红线、Git 规范
- [DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md) — 全量 Design Tokens（`rem` 变量、`@theme inline` 映射、日/夜间色板、玻璃材质、排版、层级）
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — 目录结构、Vue Router 5 + PageStack 导航分工、Cloudflare Workers + Static Assets 边缘反代与 PWA/SW 策略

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

## Cloudflare Workers + Static Assets 部署与发版

- **部署形态**：Cloudflare Workers + Static Assets 一体部署（项目名：`v2ex-h5`），`worker/index.ts` 与前端 `dist/` 通过 `npx wrangler deploy` 同步上线（静态资源不消耗 Worker 调用配额，`/api/*` 走同源边缘反代）。
- **自动发版（零 CF Token）**：本地运行 `npm run release`（`release-it`）升级版本号并推送 `v*` tag，触发 `.github/workflows/release.yml` 校验构建并同步推送 `release` 分支，由 Cloudflare 原生 Git Builds 自动部署。
- **本地模拟 Cloudflare Worker（含静态资源与反代）**：

```bash
npm run build && npm run preview:cf
```
