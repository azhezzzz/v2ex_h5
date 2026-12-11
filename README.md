# V2EX Glass H5 / PWA

面向 iOS Safari / PWA 的简洁 V2EX 浏览客户端：原生滚动、悬浮 Liquid Glass 控件、离线可读。

## 文档

- [ARCHITECTURE.md](docs/ARCHITECTURE.md)：架构、数据、Worker、PWA、发布流程与阶段计划
- [CONVENTIONS.md](docs/CONVENTIONS.md)：开发规则
- [DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md)：设计 Token

## 开发

```bash
npm install
npm run dev          # 本地开发
npm run typecheck    # 类型检查
npm run build        # 构建
npm run preview:cf   # 构建后用 wrangler 本地模拟 Worker + 静态资源
```

## 发布

```bash
npm run release      # 改版本号 + 打 v* tag + 推送；Actions 校验后推送 release 分支，Cloudflare 自动部署
```
