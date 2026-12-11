# AGENTS.md

本项目为 **V2EX Glass H5 / PWA**：Vue 3.5 + TypeScript + Vite 8 + Tailwind CSS v4 + Framework7 Vue，以纯静态资源部署在 Cloudflare Static Assets。

## 协作分工

- **主控会话（与用户直接对话的顶层 Agent）**：负责方案讨论、维护 `docs/` 与 `AGENTS.md`、验收与 Git 提交；**不直接改应用代码**，代码改动委托编码子 Agent（默认 `codex / gpt-6.1-sol`）。
- **编码子 Agent**：编写代码并运行校验；不再派生子 Agent；未经要求不执行 `git commit` / `git push`。

## 编码前必读

1. [docs/CONVENTIONS.md](docs/CONVENTIONS.md)：必须 / 禁止的规则
2. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)：系统如何运作与阶段计划
3. [docs/DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md)：Token 数值

## 红线速查（细则见 CONVENTIONS）

- 只用 `npm`；发版只用 `npm run release`；提交信息用英文类型前缀 + 中文描述。
- 保持简单清晰：常见与核心能力优先复用成熟现成库（Framework7 Vue、`@vueuse/core`、TanStack Query 等），不重复造轮子；页面文件保持扁平命名，导航统一使用 Framework7 View / Router，禁止并行维护第二套路由栈。
- 样式只用 `tokens.css` 语义 Token；禁止 `lib-flexible` / `postcss-pxtorem`；玻璃只用于悬浮控制层，并提供实色降级。
- 带 `transform` 的页面容器内禁止 `position: fixed`；禁止用 JS 模拟滚动。
- Service Worker 严禁缓存 API 请求与 `/app-config.json`。
- 仓库禁止硬编码私人代理域名或 Token；默认站点前缀为 `https://www.v2ex.com`；带 Token 的数据不持久化、不进 Query Key。
- 帖子与回复 HTML 必须经 `DOMPurify` 清洗；外链图片加 `referrerpolicy="no-referrer"`。

## 提交前校验

```bash
npm run typecheck
npm run build
npx wrangler deploy --dry-run
```
